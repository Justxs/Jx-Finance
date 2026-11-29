using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.DeleteHousehold;

public sealed class DeleteHouseholdSummary : Summary<DeleteHouseholdEndpoint>
{
    public DeleteHouseholdSummary()
    {
        Summary = "Delete a household";
        Description = "Disbands the household. Only an owner may do this. Every account, category and "
            + "tag shared into it becomes personal to the member who owns it; the memberships are kept. "
            + "Which rows were shared is recorded, so the deletion is listed in the trash and "
            + "POST /api/trash/restore brings the household back and shares those rows into it again.";
        Params["id"] = HouseholdSummaryText.Id;
        Responses[204] = "The household is gone.";
        Responses[403] = HouseholdSummaryText.NotOwner;
        Responses[404] = HouseholdSummaryText.NotFound;
    }
}

public sealed class DeleteHouseholdEndpoint(IHouseholdService householdService) : DeleteEndpoint
{
    public override void Configure()
    {
        Delete(ApiRoutes.Households + "/{id}");
        Group<HouseholdsGroup>();
        Description(d => d.ProducesProblemDetails(403).ProducesProblemDetails(404));
    }

    protected override Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken ct) =>
        householdService.DeleteAsync(id, ct);
}
