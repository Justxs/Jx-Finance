using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Auth.Setup;

public sealed class FinishSetupSummary : Summary<FinishSetupEndpoint>
{
    public FinishSetupSummary()
    {
        Summary = "Finish the guided setup";
        Description = "Clears setupPending in the settings, so the client stops opening the guided setup for "
            + "administrators. Skipping the setup calls this too. Calling it again changes nothing.";
        Responses[204] = "The guided setup is finished.";
    }
}

public sealed class FinishSetupEndpoint(ISettingsService settingsService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Post(ApiRoutes.Setup + "/finish");
        Group<SetupGroup>();
        Roles(AppRoles.Admin);
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        await settingsService.MarkSetupPendingAsync(false, ct);
        await Send.NoContentAsync(ct);
    }
}
