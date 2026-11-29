using JxFinance.Endpoints.Auth.Interfaces;

namespace JxFinance.Endpoints.Auth.Logout;

public sealed class LogoutSummary : Summary<LogoutEndpoint>
{
    public LogoutSummary()
    {
        Summary = "Sign out";
        Description = "Ends the session and clears its cookies. Safe to call when already signed out.";
        Responses[204] = "The session is gone.";
    }
}

public sealed class LogoutEndpoint(ISessionService sessionService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Post(ApiRoutes.Auth + "/logout");
        Group<AuthGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        await sessionService.SignOutAsync(ct);
        await Send.NoContentAsync(ct);
    }
}
