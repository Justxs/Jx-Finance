using JxFinance.Endpoints.Households.Interfaces;

namespace JxFinance.Endpoints.Households.DeclineHouseholdInvitation;

public sealed class DeclineHouseholdInvitationSummary : Summary<DeclineHouseholdInvitationEndpoint>
{
    public DeclineHouseholdInvitationSummary()
    {
        Summary = "Decline an invitation";
        Description = "Turns the invitation down without joining. The household's owners stop seeing it as "
            + "pending and can invite the same address again.";
        Params["invitationId"] = "The id of an invitation sent to the signed-in user's email address.";
        Responses[204] = "The invitation is declined.";
        Responses[404] = "No open invitation with that id for the signed-in user's email address.";
    }
}

public sealed class DeclineHouseholdInvitationEndpoint(IHouseholdInvitationService invitationService)
    : EndpointWithoutRequest
{
    public override void Configure()
    {
        Post(ApiRoutes.Households + "/invitations/{invitationId}/decline");
        Group<HouseholdsGroup>();
        Description(d => d.Produces(204).ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await invitationService.DeclineAsync(Route<Guid>("invitationId"), ct), ct);
}
