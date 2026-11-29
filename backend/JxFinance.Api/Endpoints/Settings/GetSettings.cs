using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Endpoints.Settings.Shared;

namespace JxFinance.Endpoints.Settings.GetSettings;

public sealed class GetSettingsSummary : Summary<GetSettingsEndpoint>
{
    public GetSettingsSummary()
    {
        Summary = "Read installation settings";
        Description = "Every signed-in user can read the settings, because they decide which pages, "
            + "currencies and defaults the client offers. Only administrators can change them.";
        Responses[200] = "The current settings.";
    }
}

public sealed class GetSettingsEndpoint(ISettingsService settingsService) : EndpointWithoutRequest<SettingsResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Settings);
        Group<SettingsGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await settingsService.GetAsync(ct), ct);
}
