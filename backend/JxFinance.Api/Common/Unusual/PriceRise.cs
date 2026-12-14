using JxFinance.Domain.Accounts;

namespace JxFinance.Common.Unusual;

public sealed record PriceRise(
    Guid OwnerId,
    AccountId AccountId,
    Guid BillId,
    string BillName,
    Guid TransactionId,
    PriceComparison Comparison,
    Currency Currency);
