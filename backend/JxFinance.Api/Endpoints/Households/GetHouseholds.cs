using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.GetHouseholds;

public sealed class GetHouseholdsSummary : Summary<GetHouseholdsEndpoint>
{
    public GetHouseholdsSummary()
    {
        Summary = "List households";
        Description = "Returns the households you belong to, each with its member list and their roles. "
            + "Households you are not a member of are never listed.";
        Responses[200] = "The households the signed-in user belongs to.";
    }
}

public sealed class GetHouseholdsEndpoint(IHouseholdService householdService)
    : EndpointWithoutRequest<IReadOnlyList<HouseholdResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Households);
        Group<HouseholdsGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await householdService.GetAllAsync(ct), ct);
}
