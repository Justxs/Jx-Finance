using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.AcceptHouseholdInvitation;

public sealed class AcceptHouseholdInvitationSummary : Summary<AcceptHouseholdInvitationEndpoint>
{
    public AcceptHouseholdInvitationSummary()
    {
        Summary = "Accept an invitation";
        Description = "Joins the household with the role the invitation names. From that moment the signed-in "
            + "user sees everything shared into the household and can share their own records into it.";
        Params["invitationId"] = "The id of an invitation sent to the signed-in user's email address.";
        Responses[200] = "The household the signed-in user has joined.";
        Responses[404] = "No open invitation with that id for the signed-in user's email address.";
    }
}

public sealed class AcceptHouseholdInvitationEndpoint(IHouseholdInvitationService invitationService)
    : EndpointWithoutRequest<HouseholdResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Households + "/invitations/{invitationId}/accept");
        Group<HouseholdsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkOrProblemAsync(await invitationService.AcceptAsync(Route<Guid>("invitationId"), ct), ct);
}
