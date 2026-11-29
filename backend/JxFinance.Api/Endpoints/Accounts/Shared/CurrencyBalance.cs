using JxFinance.Common.Json;

namespace JxFinance.Endpoints.Accounts.Shared;

public sealed record CurrencyBalance(Currency Currency, [property: Money] decimal Amount);
