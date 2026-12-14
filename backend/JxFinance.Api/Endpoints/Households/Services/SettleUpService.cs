using JxFinance.Common.SettleUp;
using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Households.Services;

[RegisterService<ISettleUpService>(LifeTime.Scoped)]
public sealed class SettleUpService(AppDbContext db, ICurrentUser currentUser) : ISettleUpService
{
    public async Task<Result<SettleUpResponse>> GetBalancesAsync(Guid householdId, CancellationToken cancellationToken)
    {
        var found = await SettleUpQueries.HouseholdAsync(db, currentUser, householdId, cancellationToken);
        if (!found.TryGetValue(out var id))
        {
            return found.Error;
        }

        var balances = (await SettleUpQueries.BalancesAsync(db, id, cancellationToken))
            .Where(b => b.Value != 0)
            .OrderBy(b => b.Key.Currency)
            .ThenByDescending(b => b.Value)
            .ToList();
        var names = await SettleUpQueries.NamesAsync(db, balances.Select(b => b.Key.Id), cancellationToken);
        var members = await SettleUpQueries.MembersAsync(db, id, cancellationToken);
        var payments = balances
            .GroupBy(b => b.Key.Currency)
            .SelectMany(group => SettleUpPlanner
                .Plan([.. group.Select(b => new MemberBalance(b.Key.Id, b.Value))])
                .Select(p => new SuggestedPaymentResponse(
                    p.FromUserId,
                    names.GetValueOrDefault(p.FromUserId, ""),
                    p.ToUserId,
                    names.GetValueOrDefault(p.ToUserId, ""),
                    group.Key,
                    p.Amount)))
            .ToList();

        return new SettleUpResponse(
            [
                .. balances.Select(b => new MemberBalanceResponse(
                    b.Key.Id,
                    names.GetValueOrDefault(b.Key.Id, ""),
                    members.Contains(b.Key.Id),
                    b.Key.Currency,
                    b.Value)),
            ],
            payments);
    }

    public async Task<IReadOnlyList<Money>> GetMyOpenBalancesAsync(CancellationToken cancellationToken)
    {
        var balances = new List<Money>();
        foreach (var household in await db.Households.Select(h => h.Id).ToListAsync(cancellationToken))
        {
            var found = await SettleUpQueries.HouseholdAsync(db, currentUser, household.Value, cancellationToken);
            if (found.TryGetValue(out var id))
            {
                balances.AddRange((await SettleUpQueries.BalancesAsync(db, id, cancellationToken))
                    .Where(b => b.Key.Id == currentUser.Id && b.Value != 0)
                    .Select(b => new Money(b.Value, b.Key.Currency)));
            }
        }

        return balances;
    }
}
