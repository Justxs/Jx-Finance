using JxFinance.Endpoints.Auth.Interfaces;

namespace JxFinance.Endpoints.Auth.Sessions;

public sealed class RevokeOtherSessionsSummary : Summary<RevokeOtherSessionsEndpoint>
{
    public RevokeOtherSessionsSummary()
    {
        Summary = "Sign out everywhere else";
        Description = "Deletes every session of the caller except the one that makes the request, "
            + "including expired and stale rows. Safe to call when no other session exists.";
        Responses[204] = "Only the current session is left.";
    }
}

public sealed class RevokeOtherSessionsEndpoint(ISessionService sessionService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Post(ApiRoutes.Auth + "/sessions/revoke-others");
        Group<AuthGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        await sessionService.RevokeOthersAsync(ct);
        await Send.NoContentAsync(ct);
    }
}
