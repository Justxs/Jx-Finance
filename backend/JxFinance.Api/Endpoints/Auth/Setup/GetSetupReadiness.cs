using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Endpoints.Settings.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Auth.Setup;

public sealed class GetSetupReadinessSummary : Summary<GetSetupReadinessEndpoint>
{
    public GetSetupReadinessSummary()
    {
        Summary = "Read what this server can run";
        Description = "Tells the guided setup which optional parts are installed where the API runs, whatever the "
            + "feature switches say: receiptReaderInstalled is true when Tesseract is available for receipt reading.";
        Responses[200] = "What the server has installed.";
    }
}

public sealed class GetSetupReadinessEndpoint(ISettingsService settingsService) : EndpointWithoutRequest<SetupReadinessResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Setup + "/readiness");
        Group<SetupGroup>();
        Roles(AppRoles.Admin);
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(settingsService.GetReadiness(), ct);
}
