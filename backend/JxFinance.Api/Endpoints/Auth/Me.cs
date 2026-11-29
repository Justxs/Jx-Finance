using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Endpoints.Auth.Shared;

namespace JxFinance.Endpoints.Auth.Me;

public sealed class MeSummary : Summary<MeEndpoint>
{
    public MeSummary()
    {
        Summary = "Get the signed-in profile";
        Description = "Returns the profile behind the current session cookie, including the role and "
            + "whether two-factor authentication is on. The client uses this to decide what to render "
            + "and to detect an expired session.";
        Responses[200] = "The profile of the signed-in user.";
        Responses[404] = "The session points at a user that no longer exists.";
    }
}

public sealed class MeEndpoint(IAuthService authService)
    : EndpointWithoutRequest<UserProfileResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Auth + "/me");
        Group<AuthGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkOrProblemAsync(await authService.GetCurrentProfileAsync(ct), ct);
}
