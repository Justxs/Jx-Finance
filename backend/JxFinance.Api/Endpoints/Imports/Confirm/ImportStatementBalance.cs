using JxFinance.Common.Json;

namespace JxFinance.Endpoints.Imports.Confirm;

public sealed record ImportStatementBalance(DateOnly ClosingDate, [property: Money] decimal ClosingBalance, Currency ClosingCurrency);
