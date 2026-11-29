using JxFinance.Domain.Accounts;
using JxFinance.Domain.Investments;

namespace JxFinance.Endpoints.Investments.Interfaces;

public interface IHoldingLedger
{
    Task<IReadOnlyCollection<InvestmentTransactionId>> NewlyOversoldAsync(
        AccountId accountId,
        Func<IEnumerable<InvestmentTransaction>, IEnumerable<InvestmentTransaction>> change,
        CancellationToken cancellationToken);
}
