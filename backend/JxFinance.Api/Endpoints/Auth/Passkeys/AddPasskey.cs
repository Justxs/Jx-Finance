using System.Globalization;
using System.Text;
using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Auth.Passkeys;

public sealed record AddPasskeyRequest(string CredentialJson, string Name)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(CultureInfo.InvariantCulture, $"CredentialJson = {SecretText.Hidden}, Name = {Name}");
        return true;
    }
}

public sealed class AddPasskeyValidator : Validator<AddPasskeyRequest>
{
    public AddPasskeyValidator()
    {
        RuleFor(r => r.CredentialJson).IsRequired().HasMaxLength(PasskeySite.CredentialJsonMaxLength);
        RuleFor(r => r.Name).IsRequired().HasMaxLength(PasskeySite.NameMaxLength);
    }
}

public sealed class AddPasskeySummary : Summary<AddPasskeyEndpoint, AddPasskeyRequest>
{
    public AddPasskeySummary()
    {
        Summary = "Finish adding a passkey";
        Description = "Verifies the credential the browser created from the registration options and stores it under the "
            + "given name. The state cookie of the registration is read and deleted; it must belong to the signed-in "
            + "user and to this session and be less than five minutes old. User verification (a PIN or biometric) "
            + "is required and no attestation is checked.";
        ExampleRequest = new AddPasskeyRequest("{\"id\":\"...\",\"type\":\"public-key\",\"response\":{}}", "Chrome on Windows");
        RequestParam(r => r.CredentialJson, "JSON text of PublicKeyCredential.toJSON() from navigator.credentials.create().");
        RequestParam(r => r.Name, "A name for the list, at most 100 characters; the client sends the browser's label.");
        Responses[201] = "The passkey was added.";
        Responses[400] = "Validation failed, the ceremony state is missing, expired or not this session's (passkey.stateInvalid), "
            + "or the credential did not verify (passkey.invalid).";
        Responses[404] = "The session points at a user that no longer exists.";
        Responses[409] = "The account already holds ten passkeys (passkey.limitReached).";
    }
}

public sealed class AddPasskeyEndpoint(IPasskeyService passkeyService)
    : Endpoint<AddPasskeyRequest, PasskeyResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Auth + "/passkeys");
        Group<AuthGroup>();
        Description(d => d.ProducesCreated<PasskeyResponse>().ProducesProblemDetails(404).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(AddPasskeyRequest req, CancellationToken ct) =>
        await Send.CreatedOrProblemAsync(
            await passkeyService.AddAsync(req, ct),
            passkey => passkey.Id,
            ct);
}
