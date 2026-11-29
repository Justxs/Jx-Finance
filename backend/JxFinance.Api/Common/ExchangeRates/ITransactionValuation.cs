using JxFinance.Domain.Accounts;

namespace JxFinance.Common.ExchangeRates;

public interface ITransactionValuation
{
    Task<Result<TransactionValue>> ValueAsync(
        AccountId accountId,
        decimal amount,
        Currency? currency,
        DateOnly date,
        IReadOnlyCollection<Currency> currenciesInUse,
        CancellationToken cancellationToken);
}
