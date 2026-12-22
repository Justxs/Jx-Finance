using JxFinance.Common.Mcp;
using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.GetHouseholdInvitations;

public sealed class GetHouseholdInvitationsSummary : Summary<GetHouseholdInvitationsEndpoint>
{
    public GetHouseholdInvitationsSummary()
    {
        Summary = "List my invitations";
        Description = "Lists the household invitations sent to the signed-in user's email address that are "
            + "still waiting for an answer, oldest first. An invitation to a deleted household is left out "
            + "until the household is restored.";
        Responses[200] = "The open invitations, possibly none.";
    }
}

public sealed class GetHouseholdInvitationsEndpoint(IHouseholdInvitationService invitationService)
    : EndpointWithoutRequest<IReadOnlyList<ReceivedInvitationResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Households + "/invitations");
        Group<HouseholdsGroup>();
        Metadata(NotAnMcpTool.Instance);
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await invitationService.GetMineAsync(ct), ct);
}
