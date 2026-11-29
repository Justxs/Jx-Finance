using System.Globalization;
using System.Text;
using JxFinance.Common.OpenApi;
using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Endpoints.Settings.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Settings.UpdateMarketPriceSettings;

public sealed record UpdateMarketPriceSettingsRequest(bool Enabled, string? EodhdApiKey = null)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(CultureInfo.InvariantCulture, $"Enabled = {Enabled}, EodhdApiKey = {SecretText.Hidden}");
        return true;
    }
}

public sealed class UpdateMarketPriceSettingsValidator : Validator<UpdateMarketPriceSettingsRequest>
{
    public UpdateMarketPriceSettingsValidator() =>
        RuleFor(r => r.EodhdApiKey).HasMaxLength(200);
}

public sealed class UpdateMarketPriceSettingsSummary : Summary<UpdateMarketPriceSettingsEndpoint, UpdateMarketPriceSettingsRequest>
{
    public UpdateMarketPriceSettingsSummary()
    {
        Summary = "Save the market price settings of this installation";
        Description = "Switches the daily fetch of closing prices on or off and saves, keeps or removes the EODHD API "
            + "key. The key is encrypted with ASP.NET Data Protection before it is stored and is never returned: the "
            + "response carries hasKey instead. While the switch is off the server makes no request to a price "
            + "provider on its own. Administrators only.";
        ExampleRequest = new UpdateMarketPriceSettingsRequest(true, "your-eodhd-key");
        RequestParam(r => r.EodhdApiKey, "Null keeps the saved key, an empty string removes it, anything else replaces it.");
        Responses[200] = "The saved settings, without the key.";
        Responses[403] = "Only administrators can change installation settings.";
        Responses[409] = SummaryText.StaleSettings;
    }
}

public sealed class UpdateMarketPriceSettingsEndpoint(IMarketPriceSettingsService marketPriceSettings)
    : Endpoint<UpdateMarketPriceSettingsRequest, MarketPriceSettingsResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Settings + "/market-prices");
        Group<SettingsGroup>();
        Roles(AppRoles.Admin);
        Description(d => d.ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(UpdateMarketPriceSettingsRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await marketPriceSettings.UpdateMarketPricesAsync(req, ct), ct);
}
