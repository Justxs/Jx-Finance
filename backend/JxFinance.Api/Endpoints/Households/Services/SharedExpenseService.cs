using JxFinance.Common.SettleUp;
using JxFinance.Common.Trash;
using JxFinance.Domain.Households;
using JxFinance.Domain.Transactions;
using JxFinance.Domain.Trash;
using JxFinance.Endpoints.Households.CreateSharedExpense;
using JxFinance.Endpoints.Households.GetSharedExpenses;
using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;
using JxFinance.Endpoints.Households.UpdateSharedExpense;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Households.Services;

[RegisterService<ISharedExpenseService>(LifeTime.Scoped)]
public sealed class SharedExpenseService(
    AppDbContext db,
    ICurrentUser currentUser,
    IDeletionRecorder deletions) : ISharedExpenseService
{
    private static readonly DomainError ExpenseMissing = EntityLookup.NotFound("Split not found.");
    private static readonly DomainError NoOtherMember =
        new(ErrorCodes.SettleUpNoOtherMember, "Split with at least one other member.");
    private static readonly DomainError SharesMismatch =
        new(ErrorCodes.SettleUpSharesMismatch, "The amounts must add up to the expense.");
    private static readonly DomainError PayerOnly = new(ErrorCodes.AccessForbidden, "Only the member who paid can do this.");

    private Guid Me => currentUser.Id;

    public async Task<Result<PagedResponse<SharedExpenseResponse>>> GetSharedExpensesAsync(
        GetSharedExpensesRequest request,
        CancellationToken cancellationToken)
    {
        var found = await SettleUpQueries.HouseholdAsync(db, currentUser, request.Id, cancellationToken);
        if (!found.TryGetValue(out var id))
        {
            return found.Error;
        }

        var page = await db.SharedExpenses
            .AsNoTracking()
            .Where(e => e.HouseholdId == id)
            .ToPageAsync(
                request,
                sorted => sorted.OrderByDescending(e => e.Date).ThenByDescending(e => e.CreatedAt).ThenBy(e => e.Id),
                cancellationToken);
        var described = await DescribeAsync(page.Items, cancellationToken);

        return new PagedResponse<SharedExpenseResponse>(described, page.Page, page.PageSize, page.Total);
    }

    public async Task<Result<SharedExpenseResponse>> CreateSharedExpenseAsync(
        CreateSharedExpenseRequest request,
        CancellationToken cancellationToken)
    {
        var found = await SettleUpQueries.HouseholdAsync(db, currentUser, request.Id, cancellationToken);
        if (!found.TryGetValue(out var householdId))
        {
            return found.Error;
        }

        var transactionId = new TransactionId(request.TransactionId);
        await using var dbTransaction = await db.Database.BeginLockedAsync(request.TransactionId, cancellationToken);
        var splittable = await SplitRules.NewSplitAsync(db, Me, transactionId, cancellationToken);
        if (!splittable.TryGetValue(out var transaction))
        {
            return splittable.Error;
        }

        var expense = new SharedExpense { HouseholdId = householdId, TransactionId = transactionId, Method = request.Method };
        Copy(transaction, expense);
        var shares = await SharesAsync(expense, request, [], cancellationToken);
        if (!shares.TryGetValue(out var rows))
        {
            return shares.Error;
        }

        db.SharedExpenses.Add(expense);
        db.SharedExpenseShares.AddRange(rows);
        if (await db.SaveOrConflictAsync(SplitRules.AlreadySplit, cancellationToken) is { } conflict)
        {
            return conflict;
        }

        await dbTransaction.CommitAsync(cancellationToken);

        return (await DescribeAsync([expense], cancellationToken))[0];
    }

    public async Task<Result<SharedExpenseResponse>> UpdateSharedExpenseAsync(
        UpdateSharedExpenseRequest request,
        CancellationToken cancellationToken)
    {
        var found = await PayersExpenseAsync(request.Id, request.ExpenseId, cancellationToken);
        if (!found.TryGetValue(out var expense))
        {
            return found.Error;
        }

        if (request.RefreshFromTransaction)
        {
            var splittable = await SplitRules.SplittableAsync(db, Me, expense.TransactionId, cancellationToken);
            if (!splittable.TryGetValue(out var transaction))
            {
                return splittable.Error;
            }

            Copy(transaction, expense);
        }

        var stored = await db.SharedExpenseShares.Where(s => s.SharedExpenseId == expense.Id).ToListAsync(cancellationToken);
        var shares = await SharesAsync(expense, request, [.. stored.Select(s => s.UserId)], cancellationToken);
        if (!shares.TryGetValue(out var wanted))
        {
            return shares.Error;
        }

        foreach (var share in stored.Where(s => wanted.TrueForAll(w => w.UserId != s.UserId)))
        {
            db.SharedExpenseShares.Remove(share);
        }

        foreach (var share in wanted)
        {
            if (stored.Find(s => s.UserId == share.UserId) is { } kept)
            {
                kept.Weight = share.Weight;
                kept.Amount = share.Amount;
            }
            else
            {
                db.SharedExpenseShares.Add(share);
            }
        }

        expense.Method = request.Method;
        await db.SaveChangesAsync(cancellationToken);

        return (await DescribeAsync([expense], cancellationToken))[0];
    }

    public async Task<Result<Guid>> DeleteSharedExpenseAsync(Guid householdId, Guid expenseId, CancellationToken cancellationToken)
    {
        var found = await PayersExpenseAsync(householdId, expenseId, cancellationToken);
        if (!found.TryGetValue(out var expense))
        {
            return found.Error;
        }

        var shares = await db.SharedExpenseShares.CountAsync(s => s.SharedExpenseId == expense.Id, cancellationToken);
        deletions.Record(
            TrashKind.SharedExpense,
            expense.Id.Value,
            SettleUpText.Split(expense.Description, expense.Date, expense.Amount, shares));
        db.SharedExpenses.Remove(expense);
        await db.SaveChangesAsync(cancellationToken);

        return expenseId;
    }

    private async Task<Result<SharedExpense>> PayersExpenseAsync(Guid householdId, Guid expenseId, CancellationToken cancellationToken)
    {
        var id = new SharedExpenseId(expenseId);
        var household = new HouseholdId(householdId);
        var found = await db.SharedExpenses.FindOrNotFoundAsync(
            e => e.Id == id && e.HouseholdId == household,
            ExpenseMissing,
            cancellationToken);

        return found.TryGetValue(out var expense) && expense.UserId != Me ? PayerOnly : found;
    }

    private static void Copy(Transaction transaction, SharedExpense expense)
    {
        expense.Date = transaction.Date;
        expense.Description = TextLimit.Ellipsize(OptionalText.Normalize(transaction.Description), SharedExpense.DescriptionMaxLength);
        expense.Amount = transaction.Amount;
    }

    private async Task<Result<List<SharedExpenseShare>>> SharesAsync(
        SharedExpense expense,
        ISharedExpenseInput input,
        IReadOnlyCollection<Guid> alreadyOn,
        CancellationToken cancellationToken)
    {
        var members = await SettleUpQueries.MembersAsync(db, expense.HouseholdId, cancellationToken);
        if (input.Shares.Any(s => !members.Contains(s.UserId) && !alreadyOn.Contains(s.UserId)))
        {
            return SettleUpQueries.NotMember;
        }

        if (input.Shares.All(s => s.UserId == Me))
        {
            return NoOtherMember;
        }

        var amounts = ShareAllocator.Allocate(
            expense.Amount.Amount,
            input.Method,
            [.. input.Shares.Select(s => new SharePart(s.Weight, s.Amount))]);
        if (amounts is null)
        {
            return SharesMismatch;
        }

        return input.Shares
            .Select((share, index) => new SharedExpenseShare
            {
                SharedExpenseId = expense.Id,
                UserId = share.UserId,
                Weight = input.Method == SplitMethod.Shares ? share.Weight : null,
                Amount = amounts[index],
            })
            .ToList();
    }

    private async Task<List<SharedExpenseResponse>> DescribeAsync(
        IReadOnlyCollection<SharedExpense> expenses,
        CancellationToken cancellationToken)
    {
        var ids = expenses.Select(e => e.Id).ToList();
        var shares = (await db.SharedExpenseShares
                .AsNoTracking()
                .Where(s => ids.Contains(s.SharedExpenseId))
                .ToListAsync(cancellationToken))
            .ToLookup(s => s.SharedExpenseId);
        var counted = await SplitRules.CountedAsync(db, expenses.Select(e => e.TransactionId), cancellationToken);
        var paidByMe = expenses.Where(e => e.UserId == Me).Select(e => e.TransactionId).ToList();
        var current = await db.Transactions
            .Where(t => paidByMe.Contains(t.Id))
            .Select(t => new { t.Id, t.Amount })
            .ToDictionaryAsync(t => t.Id, t => t.Amount, cancellationToken);
        var names = await SettleUpQueries.NamesAsync(db,
            expenses.Select(e => e.UserId).Concat(shares.SelectMany(group => group.Select(s => s.UserId))),
            cancellationToken);

        return
        [
            .. expenses.Select(expense =>
            {
                var mine = expense.UserId == Me;
                var parts = shares[expense.Id]
                    .Select(s => new ShareResponse(s.UserId, names.GetValueOrDefault(s.UserId, ""), s.Weight, s.Amount))
                    .OrderBy(s => s.Name, StringComparer.CurrentCultureIgnoreCase)
                    .ToList();
                return new SharedExpenseResponse(
                    expense.Id.Value,
                    expense.UserId,
                    names.GetValueOrDefault(expense.UserId, ""),
                    expense.Date,
                    expense.Description,
                    expense.Amount.Amount,
                    expense.Amount.Currency,
                    expense.Method,
                    parts,
                    parts.Find(s => s.UserId == Me)?.Amount,
                    counted.Contains(expense.TransactionId),
                    mine ? expense.TransactionId.Value : null,
                    mine ? current.TryGetValue(expense.TransactionId, out var amount) && amount != expense.Amount : null);
            }),
        ];
    }
}
