using System.Globalization;
using System.Text;
using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Endpoints.Auth.Shared;

namespace JxFinance.Endpoints.Auth.Login;

public sealed record LoginRequest(string Email, string Password, bool RememberMe, string? TwoFactorCode)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(
            CultureInfo.InvariantCulture,
            $"Email = {Email}, {nameof(Password)} = {SecretText.Hidden}, RememberMe = {RememberMe}, "
            + $"TwoFactorCode = {SecretText.Hidden}");
        return true;
    }
}

public sealed record LoginResponse(bool TwoFactorRequired, UserProfileResponse? Profile);

public sealed class LoginValidator : Validator<LoginRequest>
{
    public LoginValidator()
    {
        RuleFor(r => r.Email).IsEmailAddress();
        RuleFor(r => r.Password).IsRequired();
    }
}

public sealed class LoginSummary : Summary<LoginEndpoint, LoginRequest>
{
    public LoginSummary()
    {
        Summary = "Sign in";
        Description = "Exchanges an email and password for a short-lived access token and a refresh token, both set as HttpOnly cookies. When the account has "
            + "two-factor authentication enabled and no code is supplied, the response is 200 with "
            + "twoFactorRequired set and no cookie issued; repeat the call with twoFactorCode filled in. "
            + "The code may be a six-digit authenticator code or an unused recovery code. "
            + "Rate limited to 10 attempts per five minutes per client. Five wrong passwords or codes in a row lock "
            + "the account for 15 minutes; until then every attempt answers 429 with code credentials.lockedOut.";
        ExampleRequest = new LoginRequest("you@example.com", "correct horse battery staple", false, null);
        RequestParam(r => r.RememberMe, "Keeps the session for 30 days instead of one day.");
        RequestParam(r => r.TwoFactorCode, "Authenticator or recovery code; omit on the first call.");
        Responses[200] = "Signed in, or a second factor is required. Check twoFactorRequired.";
        Responses[401] = "The credentials or the authenticator code were rejected.";
        Responses[429] = "Too many sign-in attempts from this client, or the account is locked after repeated failures; wait and retry.";
    }
}

public sealed class LoginEndpoint(IAuthService authService)
    : Endpoint<LoginRequest, LoginResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Auth + "/login");
        Group<AuthGroup>();
        AllowAnonymous();
        Throttle(hitLimit: 10, durationSeconds: 300);
        Description(d => d.Produces(429).ProducesProblemDetails(401));
    }

    public override async Task HandleAsync(LoginRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await authService.LoginAsync(req, ct), ct);
}
