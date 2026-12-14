using JxFinance.Endpoints.Auth.Interfaces;

namespace JxFinance.Endpoints.Auth.TwoFactor;

public sealed record EnableTwoFactorRequest(string Code);

public sealed record EnableTwoFactorResponse(IReadOnlyList<string> RecoveryCodes);

public sealed class EnableTwoFactorValidator : Validator<EnableTwoFactorRequest>
{
    public EnableTwoFactorValidator()
    {
        RuleFor(r => r.Code).IsRequired();
    }
}

public sealed class EnableTwoFactorSummary : Summary<EnableTwoFactorEndpoint, EnableTwoFactorRequest>
{
    public EnableTwoFactorSummary()
    {
        Summary = "Finish two-factor enrolment";
        Description = "Verifies the first code produced by the authenticator and turns two-factor "
            + "authentication on. The response carries the one-time recovery codes; they are shown once "
            + "and never again, so the client must make the user save them before moving on.";
        ExampleRequest = new EnableTwoFactorRequest("123456");
        RequestParam(r => r.Code, "The six-digit code currently shown by the authenticator app.");
        Responses[200] = "Two-factor authentication is on. The recovery codes are returned once.";
        Responses[401] = "twoFactor.invalidCode: the code did not match the pending secret.";
        Responses[404] = "The session points at a user that no longer exists.";
        Responses[429] = "Too many attempts, or credentials.lockedOut after five wrong codes; wait and retry.";
    }
}

public sealed class EnableTwoFactorEndpoint(ITwoFactorService twoFactor)
    : Endpoint<EnableTwoFactorRequest, EnableTwoFactorResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Auth + "/2fa/enable");
        Group<AuthGroup>();
        Throttle(5, 300);
        Description(d => d.Produces(429).ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(EnableTwoFactorRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync((await twoFactor.EnableTwoFactorAsync(req.Code, ct)).Map(codes => new EnableTwoFactorResponse(codes)), ct);
}
