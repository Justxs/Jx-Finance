using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Endpoints.Auth.Shared;

namespace JxFinance.Endpoints.Auth.TwoFactor;

public sealed class SetupTwoFactorSummary : Summary<SetupTwoFactorEndpoint, ReauthenticateRequest>
{
    public SetupTwoFactorSummary()
    {
        Summary = "Begin two-factor enrolment";
        Description = "Generates a fresh authenticator secret and returns it as both a shared key and "
            + "an otpauth URI for a QR code. Nothing is enabled yet: enrolment only completes once the "
            + "code from the authenticator is posted to the enable endpoint. Re-authentication with the "
            + "account password is required, and the call is rate limited to five attempts per five minutes.";
        ExampleRequest = new ReauthenticateRequest("correct horse battery staple");
        Responses[200] = "The shared key and otpauth URI to enrol with.";
        Responses[400] = "password.incorrect: the password was wrong.";
        Responses[409] = "twoFactor.alreadyEnabled: two-factor authentication is already on.";
        Responses[404] = "The session points at a user that no longer exists.";
        Responses[429] = "Too many attempts; wait and retry.";
    }
}

public sealed class SetupTwoFactorEndpoint(ITwoFactorService twoFactor)
    : Endpoint<ReauthenticateRequest, TwoFactorSetupResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Auth + "/2fa/setup");
        Group<AuthGroup>();
        Throttle(5, 300);
        Description(d => d.Produces(429).ProducesProblemDetails(404).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(ReauthenticateRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await twoFactor.SetupTwoFactorAsync(req.Password, ct), ct);
}
