using JxFinance.Common.SettleUp;
using JxFinance.Domain.Households;
using JxFinance.Infrastructure.Auth;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Households.Services;

internal static class SettleUpQueries
{
    public static readonly DomainError NotMember =
        new(ErrorCodes.HouseholdNotMember, "Everyone taking part must be a member of the household.");

    public static async Task<Result<HouseholdId>> HouseholdAsync(
        AppDbContext db,
        ICurrentUser currentUser,
        Guid id,
        CancellationToken cancellationToken)
    {
        var householdId = new HouseholdId(id);
        return await HouseholdVisibility.IsVisibleAsync(db, currentUser, householdId, cancellationToken)
            ? householdId
            : EntityLookup.NotFound("Household not found.");
    }

    public static async Task<Dictionary<(Guid Id, Currency Currency), decimal>> BalancesAsync(
        AppDbContext db,
        HouseholdId householdId,
        CancellationToken cancellationToken)
    {
        var expenses = await db.SharedExpenses
            .AsNoTracking()
            .Where(e => e.HouseholdId == householdId)
            .Select(e => new { e.Id, e.UserId, e.TransactionId, e.Amount.Currency })
            .ToListAsync(cancellationToken);
        var counted = await SplitRules.CountedAsync(db, expenses.Select(e => e.TransactionId), cancellationToken);
        var countedExpenses = expenses.Where(e => counted.Contains(e.TransactionId)).ToDictionary(e => e.Id);
        var expenseIds = countedExpenses.Keys.ToList();
        var shares = await db.SharedExpenseShares
            .Where(s => expenseIds.Contains(s.SharedExpenseId))
            .Select(s => new { s.SharedExpenseId, s.UserId, s.Amount })
            .ToListAsync(cancellationToken);
        var settlements = await db.Settlements
            .AsNoTracking()
            .Where(s => s.HouseholdId == householdId)
            .Select(s => new { s.FromUserId, s.ToUserId, s.Amount })
            .ToListAsync(cancellationToken);

        return SettleUpBalances.Of(shares
            .Select(share =>
            {
                var expense = countedExpenses[share.SharedExpenseId];
                return new Owed(expense.UserId, share.UserId, expense.Currency, share.Amount);
            })
            .Concat(settlements.Select(s => new Owed(s.FromUserId, s.ToUserId, s.Amount.Currency, s.Amount.Amount))));
    }

    public static async Task<HashSet<Guid>> MembersAsync(AppDbContext db, HouseholdId householdId, CancellationToken cancellationToken) =>
        [
            .. await db.HouseholdMemberships
                .Where(m => m.HouseholdId == householdId)
                .Select(m => m.UserId)
                .ToListAsync(cancellationToken),
        ];

    public static Task<Dictionary<Guid, string>> NamesAsync(AppDbContext db, IEnumerable<Guid> userIds, CancellationToken cancellationToken) =>
        db.Users.DisplayNamesAsync(userIds, cancellationToken);
}
