using JxFinance.Common.Json;

namespace JxFinance.Endpoints.Settings.SetExchangeRate;

public sealed record SetExchangeRateRequest(
    Currency Currency,
    DateOnly Date,
    [property: Quantity] decimal? Rate);
