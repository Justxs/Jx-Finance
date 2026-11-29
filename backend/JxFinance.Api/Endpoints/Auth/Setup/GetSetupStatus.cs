using JxFinance.Endpoints.Auth.Interfaces;

namespace JxFinance.Endpoints.Auth.Setup;

public sealed class GetSetupStatusSummary : Summary<GetSetupStatusEndpoint>
{
    public GetSetupStatusSummary()
    {
        Summary = "Check whether first-run setup is needed";
        Description = "Reports whether the instance still has no administrator. The client calls this "
            + "before choosing between the setup screen and the login screen. It stays callable without "
            + "a session and discloses nothing beyond the single flag.";
        Responses[200] = "needsSetup is true while no administrator exists.";
    }
}

public sealed class GetSetupStatusEndpoint(IAuthService authService) : EndpointWithoutRequest<SetupStatusResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Setup + "/status");
        Group<SetupGroup>();
        AllowAnonymous();
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(new SetupStatusResponse(await authService.IsSetupNeededAsync(ct)), ct);
}
