using System.Globalization;
using System.Text;
using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Endpoints.Auth.Login;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Auth.Passkeys;

public sealed record PasskeySignInRequest(string CredentialJson, bool RememberMe)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(CultureInfo.InvariantCulture, $"CredentialJson = {SecretText.Hidden}, RememberMe = {RememberMe}");
        return true;
    }
}

public sealed class PasskeySignInValidator : Validator<PasskeySignInRequest>
{
    public PasskeySignInValidator()
    {
        RuleFor(r => r.CredentialJson).IsRequired().HasMaxLength(PasskeySite.CredentialJsonMaxLength);
    }
}

public sealed class PasskeySignInSummary : Summary<PasskeySignInEndpoint, PasskeySignInRequest>
{
    public PasskeySignInSummary()
    {
        Summary = "Sign in with a passkey";
        Description = "Anonymous. Verifies the assertion the browser made from the sign-in options and signs the owner of the "
            + "passkey in exactly as a password sign-in does: a session row and the jx_access and jx_refresh cookies. "
            + "A user-verified passkey is a whole sign-in, so no email, password or authenticator code is asked. "
            + "A failed assertion never counts toward the account lockout, and a temporarily locked-out account may "
            + "still sign in this way; a completed sign-in resets the failed-attempt counter. "
            + "Rate limited to 10 attempts per five minutes per client.";
        ExampleRequest = new PasskeySignInRequest("{\"id\":\"...\",\"type\":\"public-key\",\"response\":{}}", false);
        RequestParam(r => r.CredentialJson, "JSON text of PublicKeyCredential.toJSON() from navigator.credentials.get().");
        RequestParam(r => r.RememberMe, "Keeps the session for 30 days instead of one day.");
        Responses[200] = "Signed in; twoFactorRequired is always false.";
        Responses[400] = "Validation failed, or the ceremony state is missing or expired (passkey.stateInvalid).";
        Responses[401] = "The assertion did not verify (passkey.invalid), or the account is deactivated (credentials.invalid).";
        Responses[429] = "Too many attempts from this client; wait and retry.";
    }
}

public sealed class PasskeySignInEndpoint(IPasskeyService passkeyService)
    : Endpoint<PasskeySignInRequest, LoginResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Auth + "/passkeys/sign-in");
        Group<AuthGroup>();
        AllowAnonymous();
        Throttle(hitLimit: 10, durationSeconds: 300);
        Description(d => d.Produces(429).ProducesProblemDetails(401));
    }

    public override async Task HandleAsync(PasskeySignInRequest req, CancellationToken ct)
    {
        var signedIn = await passkeyService.SignInAsync(req, ct);
        if (signedIn.TryGetValue(out var response))
        {
            await Send.OkAsync(response, ct);
            return;
        }

        var status = signedIn.ErrorCode == ErrorCodes.PasskeyInvalid
            ? StatusCodes.Status401Unauthorized
            : ErrorCodes.StatusCodeFor(signedIn.ErrorCode);
        await Send.ProblemAsync(signedIn.Error, status, ct);
    }
}
