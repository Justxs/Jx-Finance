using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Endpoints.Auth.Shared;

namespace JxFinance.Endpoints.Auth.TwoFactor;

public sealed class DisableTwoFactorSummary : Summary<DisableTwoFactorEndpoint, ReauthenticateRequest>
{
    public DisableTwoFactorSummary()
    {
        Summary = "Turn two-factor authentication off";
        Description = "Removes the authenticator secret and the remaining recovery codes after "
            + "re-authenticating with the account password. Rate limited to five attempts per five minutes.";
        ExampleRequest = new ReauthenticateRequest("correct horse battery staple");
        Responses[204] = "Two-factor authentication is off.";
        Responses[400] = "password.incorrect: the password was wrong.";
        Responses[404] = "The session points at a user that no longer exists.";
        Responses[429] = "Too many attempts; wait and retry.";
    }
}

public sealed class DisableTwoFactorEndpoint(ITwoFactorService twoFactor)
    : Endpoint<ReauthenticateRequest>
{
    public override void Configure()
    {
        Post(ApiRoutes.Auth + "/2fa/disable");
        Group<AuthGroup>();
        Throttle(5, 300);
        Description(d => d.Produces(429).ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(ReauthenticateRequest req, CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await twoFactor.DisableTwoFactorAsync(req.Password, ct), ct);
}
