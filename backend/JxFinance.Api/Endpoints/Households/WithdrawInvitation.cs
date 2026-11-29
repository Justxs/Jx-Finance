using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.WithdrawInvitation;

public sealed class WithdrawInvitationSummary : Summary<WithdrawInvitationEndpoint>
{
    public WithdrawInvitationSummary()
    {
        Summary = "Withdraw an invitation";
        Description = "Withdraws an invitation nobody has answered yet, so the invited person can no longer "
            + "accept it. The owner can invite the same address again.";
        Params["id"] = HouseholdSummaryText.Id;
        Params["invitationId"] = "The id of the invitation to withdraw.";
        Responses[200] = "The household without that invitation.";
        Responses[403] = HouseholdSummaryText.NotOwner;
        Responses[404] = "No such household or invitation, or the signed-in user is not a member.";
    }
}

public sealed class WithdrawInvitationEndpoint(IHouseholdService householdService) : EndpointWithoutRequest<HouseholdResponse>
{
    public override void Configure()
    {
        Delete(ApiRoutes.Households + "/{id}/invitations/{invitationId}");
        Group<HouseholdsGroup>();
        Description(d => d.ProducesProblemDetails(403).ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkOrProblemAsync(
            await householdService.WithdrawInvitationAsync(Route<Guid>("id"), Route<Guid>("invitationId"), ct),
            ct);
}
