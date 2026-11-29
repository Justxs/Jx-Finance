using JxFinance.Domain.Contacts;
using JxFinance.Domain.Households;
using JxFinance.Domain.Transactions;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Common.SettleUp;

public static class SplitRules
{
    public static readonly DomainError AlreadySplit = new(ErrorCodes.SettleUpAlreadySplit, "This expense is already split.");

    private static readonly DomainError TransactionNotFound = new(ErrorCodes.ReferenceNotFound, "Transaction not found.");
    private static readonly DomainError NotPayer =
        new(ErrorCodes.SettleUpNotPayer, "Only an expense paid from an account you own can be split.");
    private static readonly DomainError NotExpense = new(ErrorCodes.SettleUpNotExpense, "Only an expense can be split.");

    public static async Task<Result<Transaction>> SplittableAsync(
        AppDbContext db,
        Guid payerId,
        TransactionId transactionId,
        CancellationToken cancellationToken)
    {
        var transaction = await db.Transactions.AsNoTracking().FirstOrDefaultAsync(t => t.Id == transactionId, cancellationToken);
        return await RefusedAsync(db, payerId, transaction, cancellationToken) is { } refused ? refused : transaction!;
    }

    public static async Task<Result<Transaction>> NewSplitAsync(
        AppDbContext db,
        Guid payerId,
        TransactionId transactionId,
        CancellationToken cancellationToken)
    {
        var found = await SplittableAsync(db, payerId, transactionId, cancellationToken);
        return found.IsSuccess && await IsSplitAsync(db, transactionId, Guid.Empty, cancellationToken) ? AlreadySplit : found;
    }

    public static async Task<DomainError?> RefusedAsync(
        AppDbContext db,
        Guid payerId,
        Transaction? transaction,
        CancellationToken cancellationToken)
    {
        if (transaction is null)
        {
            return TransactionNotFound;
        }

        if (!await db.Accounts.AnyAsync(a => a.Id == transaction.AccountId && a.UserId == payerId, cancellationToken))
        {
            return NotPayer;
        }

        return transaction is { Type: FlowType.Expense, Amount.Amount: > 0 } ? null : NotExpense;
    }

    public static async Task<bool> IsSplitAsync(
        AppDbContext db,
        TransactionId transactionId,
        Guid exceptId,
        CancellationToken cancellationToken)
    {
        var expense = new SharedExpenseId(exceptId);
        var contactSplit = new ContactSplitId(exceptId);
        return await db.SharedExpenses
                .IgnoreQueryFilters(QueryFilters.OwnerOnly)
                .AnyAsync(e => e.TransactionId == transactionId && e.Id != expense, cancellationToken)
            || await db.ContactSplits
                .IgnoreQueryFilters(QueryFilters.OwnerOnly)
                .AnyAsync(s => s.TransactionId == transactionId && s.Id != contactSplit, cancellationToken);
    }

    public static async Task<HashSet<TransactionId>> CountedAsync(
        AppDbContext db,
        IEnumerable<TransactionId> transactionIds,
        CancellationToken cancellationToken)
    {
        var ids = transactionIds.ToList();
        return
        [
            .. await db.Transactions
                .IgnoreQueryFilters(QueryFilters.OwnerOnly)
                .Where(t => ids.Contains(t.Id))
                .Select(t => t.Id)
                .ToListAsync(cancellationToken),
        ];
    }
}
