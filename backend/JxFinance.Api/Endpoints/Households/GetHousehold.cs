using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.GetHousehold;

public sealed class GetHouseholdSummary : Summary<GetHouseholdEndpoint>
{
    public GetHouseholdSummary()
    {
        Summary = "Get one household";
        Description = "Returns a household with its members. A household you are not a member of is "
            + "reported as missing rather than forbidden, so the endpoint cannot be used to discover "
            + "that a given household exists.";
        Params["id"] = HouseholdSummaryText.Id;
        Responses[200] = "The household and its members.";
        Responses[404] = HouseholdSummaryText.NotFound;
    }
}

public sealed class GetHouseholdEndpoint(IHouseholdService householdService)
    : EndpointWithoutRequest<HouseholdResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Households + "/{id}");
        Group<HouseholdsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkOrProblemAsync(await householdService.GetByIdAsync(Route<Guid>("id"), ct), ct);
}
