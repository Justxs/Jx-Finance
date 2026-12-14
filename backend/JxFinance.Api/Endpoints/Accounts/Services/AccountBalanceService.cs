using JxFinance.Common.ExchangeRates;
using JxFinance.Domain.Accounts;
using JxFinance.Endpoints.Accounts.Interfaces;
using JxFinance.Endpoints.Accounts.Shared;
using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Accounts.Services;

[RegisterService<IAccountBalanceService>(LifeTime.Scoped)]
public sealed class AccountBalanceService(
    AppDbContext db,
    IExchangeRateService rates,
    IHoldingsValuation holdings) : IAccountBalanceService
{
    public async Task<(decimal Total, bool IsComplete)> GetReportingTotalAsync(
        DateOnly? asOf,
        CancellationToken cancellationToken)
    {
        var accounts = await db.Accounts.AsNoTracking().ToListAsync(cancellationToken);
        var balances = (await GetBalancesAsync(accounts, asOf, cancellationToken)).Values;
        return (balances.Sum(b => b.Reporting.Amount), balances.All(b => b.IsComplete));
    }

    public async Task<IReadOnlyDictionary<AccountId, decimal>> GetReportingBalancesAsync(
        IReadOnlyCollection<AccountId> accountIds,
        CancellationToken cancellationToken)
    {
        var wanted = accountIds.Distinct().ToList();
        if (wanted.Count == 0)
        {
            return new Dictionary<AccountId, decimal>();
        }

        var accounts = await db.Accounts.AsNoTracking().Where(a => wanted.Contains(a.Id)).ToListAsync(cancellationToken);
        var balances = await GetBalancesAsync(accounts, null, cancellationToken);

        return balances.ToDictionary(entry => entry.Key, entry => entry.Value.Reporting.Amount);
    }

    public async Task<IReadOnlyDictionary<AccountId, AccountBalance>> GetBalancesAsync(
        IReadOnlyList<Account> accounts,
        DateOnly? asOf,
        CancellationToken cancellationToken)
    {
        var ids = accounts.Select(a => a.Id).ToList();
        var movements = new Dictionary<(AccountId Account, Currency Currency), decimal>();

        void Apply(AccountId account, Currency currency, decimal amount) =>
            movements[(account, currency)] = movements.GetValueOrDefault((account, currency)) + amount;

        foreach (var account in accounts)
        {
            Apply(account.Id, account.Currency, account.StartingBalance.Amount);
        }

        var moved = await AccountMovements.SumAsync(db, ids, asOf, cancellationToken);
        moved.ForEach(m => Apply(m.AccountId, m.Currency, m.Amount));

        var holdingValues = await holdings.ValueAsync(ids, asOf, cancellationToken);

        var table = asOf is { } date
            ? await rates.GetForDateAsync(date, cancellationToken)
            : await rates.GetLatestAsync(cancellationToken);
        var reporting = rates.ReportingCurrency;
        var fresh = rates.IsFresh(table, asOf);

        return accounts.ToDictionary(
            account => account.Id,
            account =>
            {
                var held = movements
                    .Where(m => m.Key.Account == account.Id && (m.Value != 0m || m.Key.Currency == account.Currency))
                    .Select(m => new Money(m.Value, m.Key.Currency))
                    .OrderBy(m => m.Currency == account.Currency ? 0 : 1)
                    .ThenBy(m => m.Currency.Code, StringComparer.Ordinal)
                    .ToList();

                (decimal Value, bool IsComplete) holdingValue = holdingValues.GetValueOrDefault(account.Id, (0m, true));
                decimal? In(Money money, Currency currency) =>
                    fresh || money.Currency == currency ? table.Convert(money.Amount, money.Currency, currency) : null;

                return new AccountBalance(
                    held,
                    new Money(held.Sum(m => In(m, account.Currency) ?? 0m), account.Currency),
                    new Money(held.Sum(m => In(m, reporting) ?? 0m) + holdingValue.Value, reporting),
                    new Money(holdingValue.Value, reporting),
                    In(account.StartingBalance, reporting) ?? 0m,
                    holdingValue.IsComplete && held.All(m => In(m, reporting) is not null));
            });
    }
}
