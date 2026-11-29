using System.Globalization;
using System.Text;
using JxFinance.Endpoints.Auth.Interfaces;

namespace JxFinance.Endpoints.Auth.VerifyEmail;

public sealed record VerifyEmailRequest(string Email, string Token)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(CultureInfo.InvariantCulture, $"Email = {Email}, Token = {SecretText.Hidden}");
        return true;
    }
}

public sealed class VerifyEmailValidator : Validator<VerifyEmailRequest>
{
    public VerifyEmailValidator()
    {
        RuleFor(r => r.Email).IsEmailAddress();
        RuleFor(r => r.Token).IsRequired().HasMaxLength(1000);
    }
}

public sealed class VerifyEmailSummary : Summary<VerifyEmailEndpoint, VerifyEmailRequest>
{
    public VerifyEmailSummary()
    {
        Summary = "Confirm an email address";
        Description = "Consumes the token from the confirmation link and marks the address confirmed. The token is "
            + "ASP.NET Identity's own email-confirmation token and is valid for one day. Opening the link again after "
            + "the address is confirmed answers 204, so a second click is not an error; an unknown address, an expired "
            + "token and a tampered token answer 400 email.tokenInvalid. The call needs no session, because the person "
            + "reading the mailbox may not be signed in. An unconfirmed address blocks nothing but unsolicited mail to "
            + "it, so nothing else changes. Rate limited to 10 calls per five minutes per client.";
        ExampleRequest = new VerifyEmailRequest("you@example.com", "CfDJ8…");
        RequestParam(r => r.Token, "The token from the emailed link, sent back unchanged.");
        Responses[204] = "The address is confirmed.";
        Responses[400] = "The link is no longer valid; ask for a new one from the profile.";
        Responses[429] = "Too many attempts from this client; wait and retry.";
    }
}

public sealed class VerifyEmailEndpoint(IAccountEmailService accountEmails) : Endpoint<VerifyEmailRequest>
{
    public override void Configure()
    {
        Post(ApiRoutes.Auth + "/verify-email");
        Group<AuthGroup>();
        AllowAnonymous();
        Throttle(hitLimit: 10, durationSeconds: 300);
        Description(d => d.Produces(429));
    }

    public override async Task HandleAsync(VerifyEmailRequest req, CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await accountEmails.ConfirmEmailAsync(req.Email.Trim(), req.Token, ct), ct);
}
