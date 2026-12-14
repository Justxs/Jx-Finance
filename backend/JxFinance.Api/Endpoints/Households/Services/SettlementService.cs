using JxFinance.Common.SettleUp;
using JxFinance.Common.Trash;
using JxFinance.Domain.Accounts;
using JxFinance.Domain.Households;
using JxFinance.Domain.Transfers;
using JxFinance.Domain.Trash;
using JxFinance.Endpoints.Households.CreateSettlement;
using JxFinance.Endpoints.Households.GetSettlements;
using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;
using JxFinance.Endpoints.Transfers.CreateTransfer;
using JxFinance.Endpoints.Transfers.Interfaces;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Households.Services;

[RegisterService<ISettlementService>(LifeTime.Scoped)]
public sealed class SettlementService(
    AppDbContext db,
    ICurrentUser currentUser,
    IDeletionRecorder deletions,
    ITransferService transfers) : ISettlementService
{
    private static readonly DomainError SettlementMissing = EntityLookup.NotFound("Payment not found.");
    private static readonly DomainError AccountNotFound = new(ErrorCodes.ReferenceNotFound, "Account not found.");
    private static readonly DomainError TransferNotFound = new(ErrorCodes.ReferenceNotFound, "Transfer not found.");
    private static readonly DomainError PartiesOnly = new(ErrorCodes.AccessForbidden, "Only the payer or the payee can do this.");
    private static readonly DomainError AccountOwner = new(
        ErrorCodes.SettleUpAccountOwner,
        "The money must leave an account of the payer and arrive in an account of the payee.");
    private static readonly DomainError CurrencyMismatch =
        new(ErrorCodes.SettleUpCurrencyMismatch, "Both accounts must be held in the payment's currency.");
    private static readonly DomainError TransferTaken =
        new(ErrorCodes.SettleUpTransferTaken, "That transfer already settles another payment.");

    private Guid Me => currentUser.Id;

    public async Task<Result<PagedResponse<HouseholdSettlementResponse>>> GetSettlementsAsync(
        GetSettlementsRequest request,
        CancellationToken cancellationToken)
    {
        var found = await SettleUpQueries.HouseholdAsync(db, currentUser, request.Id, cancellationToken);
        if (!found.TryGetValue(out var id))
        {
            return found.Error;
        }

        var page = await db.Settlements
            .AsNoTracking()
            .Where(s => s.HouseholdId == id)
            .ToPageAsync(
                request,
                sorted => sorted.OrderByDescending(s => s.Date).ThenByDescending(s => s.CreatedAt).ThenBy(s => s.Id),
                cancellationToken);
        var names = await SettleUpQueries.NamesAsync(db, page.Items.SelectMany(s => new[] { s.FromUserId, s.ToUserId }), cancellationToken);

        return page.Map(s => ToResponse(s, names));
    }

    public async Task<Result<HouseholdSettlementResponse>> CreateSettlementAsync(
        CreateSettlementRequest request,
        CancellationToken cancellationToken)
    {
        var found = await SettleUpQueries.HouseholdAsync(db, currentUser, request.Id, cancellationToken);
        if (!found.TryGetValue(out var householdId))
        {
            return found.Error;
        }

        if (Me != request.FromUserId && Me != request.ToUserId)
        {
            return PartiesOnly;
        }

        if (!await ArePartiesAsync(householdId, [request.FromUserId, request.ToUserId], cancellationToken))
        {
            return SettleUpQueries.NotMember;
        }

        var settlement = new Settlement
        {
            HouseholdId = householdId,
            FromUserId = request.FromUserId,
            ToUserId = request.ToUserId,
            Amount = new Money(request.Amount, request.Currency),
            Date = request.Date,
            Note = OptionalText.Normalize(request.Note),
        };

        await using var dbTransaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var linked = await LinkTransferAsync(request, settlement.Note, cancellationToken);
        if (!linked.TryGetValue(out var transferId))
        {
            return linked.Error;
        }

        settlement.TransferId = transferId;
        db.Settlements.Add(settlement);
        if (await db.SaveOrConflictAsync(TransferTaken, cancellationToken) is { } conflict)
        {
            return conflict;
        }

        await dbTransaction.CommitAsync(cancellationToken);

        var names = await SettleUpQueries.NamesAsync(db, [settlement.FromUserId, settlement.ToUserId], cancellationToken);
        return ToResponse(settlement, names);
    }

    public async Task<Result<Guid>> DeleteSettlementAsync(Guid householdId, Guid settlementId, CancellationToken cancellationToken)
    {
        var id = new SettlementId(settlementId);
        var household = new HouseholdId(householdId);
        if (await db.Settlements.FirstOrDefaultAsync(s => s.Id == id && s.HouseholdId == household, cancellationToken) is not { } settlement)
        {
            return SettlementMissing;
        }

        if (Me != settlement.FromUserId && Me != settlement.ToUserId)
        {
            return PartiesOnly;
        }

        var names = await SettleUpQueries.NamesAsync(db, [settlement.FromUserId, settlement.ToUserId], cancellationToken);
        deletions.Record(
            TrashKind.Settlement,
            settlementId,
            SettleUpText.Paid(names.GetValueOrDefault(settlement.FromUserId, ""), names.GetValueOrDefault(settlement.ToUserId, ""), settlement.Amount));
        db.Settlements.Remove(settlement);
        await db.SaveChangesAsync(cancellationToken);

        return settlementId;
    }

    private async Task<Result<TransferId?>> LinkTransferAsync(
        CreateSettlementRequest request,
        string? description,
        CancellationToken cancellationToken)
    {
        if (request.Transfer is { } transfer)
        {
            if (await RefusedAccountsAsync(request, transfer.FromAccountId, transfer.ToAccountId, cancellationToken) is { } refused)
            {
                return refused;
            }

            var created = await transfers.CreateAsync(
                new CreateTransferRequest(transfer.FromAccountId, transfer.ToAccountId, request.Amount, request.Date, description, request.Currency),
                cancellationToken);
            return created.TryGetValue(out var written) ? new TransferId(written.Id) : created.Error;
        }

        if (request.TransferId is not { } id)
        {
            return (TransferId?)null;
        }

        var transferId = new TransferId(id);
        var existing = await db.Transfers.AsNoTracking().FirstOrDefaultAsync(t => t.Id == transferId, cancellationToken);
        if (existing is null)
        {
            return TransferNotFound;
        }

        if (await RefusedAccountsAsync(request, existing.FromAccountId.Value, existing.ToAccountId.Value, cancellationToken) is { } wrong)
        {
            return wrong;
        }

        if (existing.Amount.Currency != request.Currency)
        {
            return CurrencyMismatch;
        }

        return await db.Settlements.IgnoreQueryFilters(QueryFilters.OwnerOnly).AnyAsync(s => s.TransferId == transferId, cancellationToken)
            ? TransferTaken
            : transferId;
    }

    private async Task<DomainError?> RefusedAccountsAsync(
        CreateSettlementRequest request,
        Guid fromAccountId,
        Guid toAccountId,
        CancellationToken cancellationToken)
    {
        var from = new AccountId(fromAccountId);
        var to = new AccountId(toAccountId);
        var accounts = await db.Accounts
            .Where(a => a.Id == from || a.Id == to)
            .Select(a => new { a.Id, a.UserId, a.StartingBalance.Currency })
            .ToListAsync(cancellationToken);
        var source = accounts.Find(a => a.Id == from);
        var target = accounts.Find(a => a.Id == to);
        if (source is null || target is null)
        {
            return AccountNotFound;
        }

        if (source.UserId != request.FromUserId || target.UserId != request.ToUserId)
        {
            return AccountOwner;
        }

        return source.Currency == request.Currency && target.Currency == request.Currency ? null : CurrencyMismatch;
    }

    private async Task<bool> ArePartiesAsync(HouseholdId householdId, Guid[] userIds, CancellationToken cancellationToken)
    {
        var members = await SettleUpQueries.MembersAsync(db, householdId, cancellationToken);
        if (userIds.All(members.Contains))
        {
            return true;
        }

        var owing = (await SettleUpQueries.BalancesAsync(db, householdId, cancellationToken))
            .Where(b => b.Value != 0)
            .Select(b => b.Key.Id)
            .ToHashSet();
        return userIds.All(id => members.Contains(id) || owing.Contains(id));
    }

    private static HouseholdSettlementResponse ToResponse(Settlement settlement, Dictionary<Guid, string> names) => new(
        settlement.Id.Value,
        settlement.FromUserId,
        names.GetValueOrDefault(settlement.FromUserId, ""),
        settlement.ToUserId,
        names.GetValueOrDefault(settlement.ToUserId, ""),
        settlement.Amount.Amount,
        settlement.Amount.Currency,
        settlement.Date,
        settlement.Note,
        settlement.TransferId is not null);
}
