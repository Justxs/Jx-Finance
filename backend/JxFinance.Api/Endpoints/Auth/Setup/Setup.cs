using System.Globalization;
using System.Text;
using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Endpoints.Auth.Shared;

namespace JxFinance.Endpoints.Auth.Setup;

public sealed record SetupRequest(string Email, string Password, string DisplayName)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(CultureInfo.InvariantCulture, $"Email = {Email}, {nameof(Password)} = {SecretText.Hidden}, DisplayName = {DisplayName}");
        return true;
    }
}

public sealed class SetupValidator : Validator<SetupRequest>
{
    public SetupValidator()
    {
        RuleFor(r => r.Email).IsEmailAddress();
        RuleFor(r => r.Password).IsNewPassword();
        RuleFor(r => r.DisplayName).IsRequired().HasMaxLength(100);
    }
}

public sealed class SetupSummary : Summary<SetupEndpoint, SetupRequest>
{
    public SetupSummary()
    {
        Summary = "Provision the first administrator";
        Description = "Creates the administrator account on a fresh instance and signs this browser in with a "
            + "session that is not remembered, then marks the guided setup as pending in the settings. It works "
            + "exactly once: once an administrator exists the endpoint answers 409 for good. Rate limited to five "
            + "attempts per five minutes per client.";
        ExampleRequest = new SetupRequest("admin@example.com", "correct horse battery staple", "Admin");
        Responses[200] = "The administrator account was created and signed in; its profile is returned.";
        Responses[400] = "The email or password did not pass validation.";
        Responses[409] = "An administrator already exists; setup is closed.";
        Responses[429] = "Too many setup attempts; wait and retry.";
    }
}

public sealed class SetupEndpoint(IAuthService authService, IUserProfiles profiles) : Endpoint<SetupRequest, UserProfileResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Setup);
        Group<SetupGroup>();
        AllowAnonymous();
        Throttle(hitLimit: 5, durationSeconds: 300);
        Description(d => d.Produces(429).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(SetupRequest req, CancellationToken ct)
    {
        var provisioned = await authService.ProvisionAdminAsync(req.Email.Trim(), req.Password, req.DisplayName.Trim(), ct);
        if (!provisioned.TryGetValue(out var user))
        {
            await Send.ProblemAsync(provisioned.Error, ct);
            return;
        }

        var profile = await profiles.ToProfileAsync(user);
        await Send.OkAsync(profile, ct);
    }
}
