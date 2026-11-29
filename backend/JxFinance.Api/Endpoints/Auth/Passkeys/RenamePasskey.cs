using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Auth.Passkeys;

public sealed record RenamePasskeyRequest(string Id, string Name);

public sealed class RenamePasskeyValidator : Validator<RenamePasskeyRequest>
{
    public RenamePasskeyValidator()
    {
        RuleFor(r => r.Name).IsRequired().HasMaxLength(PasskeySite.NameMaxLength);
    }
}

public sealed class RenamePasskeySummary : Summary<RenamePasskeyEndpoint, RenamePasskeyRequest>
{
    public RenamePasskeySummary()
    {
        Summary = "Rename a passkey";
        Description = "Changes the name the list shows for one of your passkeys. Nothing else about the passkey changes.";
        ExampleRequest = new RenamePasskeyRequest("pQx0Yq1bTj6T0l7c3m2hVw", "Phone");
        Params["id"] = "The base64url credential id, as returned by the passkey list.";
        Responses[200] = "The renamed passkey.";
        Responses[400] = "Validation failed.";
        Responses[404] = "No passkey with this id belongs to the signed-in user.";
    }
}

public sealed class RenamePasskeyEndpoint(IPasskeyService passkeyService)
    : Endpoint<RenamePasskeyRequest, PasskeyResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Auth + "/passkeys/{id}");
        Group<AuthGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(RenamePasskeyRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await passkeyService.RenameAsync(req, ct), ct);
}
