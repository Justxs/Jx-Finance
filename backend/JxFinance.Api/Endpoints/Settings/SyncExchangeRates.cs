using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Endpoints.Settings.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Settings.SyncExchangeRates;

public sealed class SyncExchangeRatesSummary : Summary<SyncExchangeRatesEndpoint>
{
    public SyncExchangeRatesSummary()
    {
        Summary = "Fetch exchange rates now";
        Description = "Administrators only. Fetches reference rates published since the newest stored "
            + "date. It works even when automatic sync is turned off.";
        Responses[200] = "How many rates were added and the newest rate date now stored.";
        Responses[403] = "Only administrators can sync rates.";
    }
}

public sealed class SyncExchangeRatesEndpoint(IExchangeRateSyncService exchangeRateSync)
    : EndpointWithoutRequest<ExchangeRateSyncResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Settings + "/exchange-rates/sync");
        Group<SettingsGroup>();
        Roles(AppRoles.Admin);
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await exchangeRateSync.SyncExchangeRatesAsync(ct), ct);
}
