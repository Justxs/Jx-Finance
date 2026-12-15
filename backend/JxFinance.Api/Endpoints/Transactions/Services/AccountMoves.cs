using JxFinance.Domain.Accounts;
using JxFinance.Domain.Transactions;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Transactions.Services;

public static class AccountMoves
{
    public static readonly DomainError ImportConflict = new(
        ErrorCodes.TransactionImportConflict,
        "Moving this entry would duplicate an import reference on the destination account.");

    private static readonly DomainError ConversionFee = new(
        ErrorCodes.TransactionConversionFee,
        "This is the fee of a currency conversion, which stays on the conversion's account.");

    private static readonly DomainError PayerDoesNotOwn = new(
        ErrorCodes.SettleUpNotPayer,
        "This expense is split, and the member who paid it does not own that account.");

    private static readonly DomainError DebtNotShared = new(
        ErrorCodes.HouseholdReferenceNotShared,
        "This pays a shared debt, so it can only be on an account shared with the debt's household.");

    public static async Task<Dictionary<TransactionId, DomainError>> RefusalsAsync(
        AppDbContext db,
        IReadOnlyList<Transaction> rows,
        Account target,
        CancellationToken cancellationToken)
    {
        var ids = rows.Select(t => t.Id).ToList();
        var nullableIds = ids.Select(id => (TransactionId?)id).ToList();
        var fees = await db.CurrencyConversions
            .Where(c => nullableIds.Contains(c.FeeTransactionId))
            .Select(c => c.FeeTransactionId)
            .ToListAsync(cancellationToken);
        var payers = await db.SharedExpenses
            .IgnoreQueryFilters(QueryFilters.OwnerOnly)
            .Where(e => ids.Contains(e.TransactionId))
            .Select(e => new { e.TransactionId, e.UserId })
            .ToListAsync(cancellationToken);
        payers.AddRange(await db.ContactSplits
            .IgnoreQueryFilters(QueryFilters.OwnerOnly)
            .Where(s => ids.Contains(s.TransactionId))
            .Select(s => new { s.TransactionId, s.UserId })
            .ToListAsync(cancellationToken));
        var sharedDebts = await db.DebtPayments
            .IgnoreQueryFilters(QueryFilters.OwnerOnly)
            .Where(p => ids.Contains(p.TransactionId))
            .Join(
                db.Debts.IgnoreQueryFilters(QueryFilters.OwnerOnly).Where(d => d.Scope == Scope.Shared),
                p => p.DebtId,
                d => d.Id,
                (p, d) => new { p.TransactionId, d.HouseholdId })
            .ToListAsync(cancellationToken);

        var refusals = new Dictionary<TransactionId, DomainError>();
        foreach (var feeId in fees.OfType<TransactionId>())
        {
            refusals.TryAdd(feeId, ConversionFee);
        }

        foreach (var split in payers.Where(p => p.UserId != target.UserId))
        {
            refusals.TryAdd(split.TransactionId, PayerDoesNotOwn);
        }

        foreach (var payment in sharedDebts.Where(p => target.Scope != Scope.Shared || target.HouseholdId != p.HouseholdId))
        {
            refusals.TryAdd(payment.TransactionId, DebtNotShared);
        }

        var imported = rows.Where(t => t.ImportRef != null && !refusals.ContainsKey(t.Id)).ToList();
        if (imported.Count > 0)
        {
            var refs = imported.Select(t => t.ImportRef!).ToList();
            var existing = await db.Transactions
                .IgnoreQueryFilters(QueryFilters.SoftDeleteOnly)
                .Where(t => t.AccountId == target.Id && t.ImportRef != null && refs.Contains(t.ImportRef))
                .Select(t => t.ImportRef!)
                .Union(db.TransferImports.Where(r => r.AccountId == target.Id && refs.Contains(r.ImportRef)).Select(r => r.ImportRef))
                .ToHashSetAsync(cancellationToken);
            foreach (var group in imported.GroupBy(t => t.ImportRef!))
            {
                if (existing.Contains(group.Key) || group.Count() > 1)
                {
                    foreach (var row in group)
                    {
                        refusals.Add(row.Id, ImportConflict);
                    }
                }
            }
        }

        return refusals;
    }
}
