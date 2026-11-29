using JxFinance.Endpoints.Auth.Interfaces;

namespace JxFinance.Endpoints.Auth.Passkeys;

public sealed class RemovePasskeySummary : Summary<RemovePasskeyEndpoint>
{
    public RemovePasskeySummary()
    {
        Summary = "Remove a passkey";
        Description = "Deletes one of your passkeys, so it can no longer sign in. Sessions that are already open stay open; "
            + "sign out everywhere else to end them.";
        Params["id"] = "The base64url credential id, as returned by the passkey list.";
        Responses[204] = "The passkey is gone.";
        Responses[404] = "No passkey with this id belongs to the signed-in user.";
    }
}

public sealed class RemovePasskeyEndpoint(IPasskeyService passkeyService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Delete(ApiRoutes.Auth + "/passkeys/{id}");
        Group<AuthGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await passkeyService.RemoveAsync(Route<string>("id")!, ct), ct);
}
