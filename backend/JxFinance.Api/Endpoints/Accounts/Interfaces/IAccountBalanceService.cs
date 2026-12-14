using JxFinance.Domain.Accounts;
using JxFinance.Endpoints.Accounts.Shared;

namespace JxFinance.Endpoints.Accounts.Interfaces;

public interface IAccountBalanceService
{
    Task<(decimal Total, bool IsComplete)> GetReportingTotalAsync(DateOnly? asOf, CancellationToken cancellationToken);

    Task<IReadOnlyDictionary<AccountId, decimal>> GetReportingBalancesAsync(
        IReadOnlyCollection<AccountId> accountIds,
        CancellationToken cancellationToken);

    Task<IReadOnlyDictionary<AccountId, AccountBalance>> GetBalancesAsync(
        IReadOnlyList<Account> accounts,
        DateOnly? asOf,
        CancellationToken cancellationToken);
}
