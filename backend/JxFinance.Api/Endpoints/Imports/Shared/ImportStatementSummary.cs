using JxFinance.Common.Json;

namespace JxFinance.Endpoints.Imports.Shared;

public sealed record ImportStatementSummary(
    string? Iban,
    bool IbanMatchesAccount,
    Guid? OtherAccountId,
    int NotBooked,
    int Unreadable,
    IReadOnlyList<int> UnreadableEntries,
    DateOnly? ClosingDate,
    [property: Money] decimal? ClosingBalance,
    Currency? ClosingCurrency,
    [property: Money] decimal? LedgerBalanceAtClose);
