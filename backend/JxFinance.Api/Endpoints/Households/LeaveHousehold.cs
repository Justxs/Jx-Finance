using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.LeaveHousehold;

public sealed class LeaveHouseholdSummary : Summary<LeaveHouseholdEndpoint>
{
    public LeaveHouseholdSummary()
    {
        Summary = "Leave a household";
        Description = "Takes the signed-in user out of the household, as an owner removing them would. "
            + "Everything they shared into it becomes personal again and they stop seeing what the others "
            + "shared. The last owner cannot leave: they make another member an owner or delete the household.";
        Params["id"] = HouseholdSummaryText.Id;
        Responses[204] = "The signed-in user is no longer a member.";
        Responses[400] = "The signed-in user is the household's only owner.";
        Responses[404] = HouseholdSummaryText.NotFound;
    }
}

public sealed class LeaveHouseholdEndpoint(IHouseholdService householdService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Post(ApiRoutes.Households + "/{id}/leave");
        Group<HouseholdsGroup>();
        Description(d => d.Produces(204).ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await householdService.LeaveAsync(Route<Guid>("id"), ct), ct);
}
