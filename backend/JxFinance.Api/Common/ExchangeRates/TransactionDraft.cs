using JxFinance.Domain.Accounts;
using JxFinance.Domain.Categories;
using JxFinance.Domain.Transactions;

namespace JxFinance.Common.ExchangeRates;

public sealed record TransactionDraft(AccountId AccountId, FlowType Type, decimal Amount, DateOnly Date, TransactionSource Source)
{
    public Currency? Currency { get; init; }
    public IReadOnlyCollection<Currency> CurrenciesInUse { get; init; } = [];
    public CategoryId? CategoryId { get; init; }
    public string? Description { get; init; }
    public string? Payee { get; init; }
    public string? ImportRef { get; init; }
    public TransactionId? RefundOfTransactionId { get; init; }
    public short? SpreadMonths { get; init; }
    public SpreadDirection SpreadDirection { get; init; }

    public Transaction ToEntity(TransactionValue value) => new()
    {
        AccountId = AccountId,
        CategoryId = CategoryId,
        Type = Type,
        RefundOfTransactionId = RefundOfTransactionId,
        Amount = value.Amount,
        ReportingAmount = value.ReportingAmount,
        Date = Date,
        Description = Description,
        Payee = Payee,
        Source = Source,
        ImportRef = ImportRef,
        SpreadMonths = SpreadMonths,
        SpreadDirection = SpreadDirection,
    };
}
