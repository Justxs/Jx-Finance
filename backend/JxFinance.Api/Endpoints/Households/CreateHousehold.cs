using JxFinance.Common.OpenApi;
using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.CreateHousehold;

public sealed record CreateHouseholdRequest(string Name) : IHouseholdInput;

public sealed class CreateHouseholdValidator : HouseholdInputValidator<CreateHouseholdRequest>;

public sealed class CreateHouseholdSummary : Summary<CreateHouseholdEndpoint, CreateHouseholdRequest>
{
    public CreateHouseholdSummary()
    {
        Summary = "Create a household";
        Description = "Creates a household and makes you its owner. A household is the unit that "
            + "shared accounts, categories, and transactions belong to; adding members is what gives "
            + "other people sight of that data.";
        ExampleRequest = new CreateHouseholdRequest("Home");
        Responses[201] = "The household was created. The Location header points at it.";
        Responses[400] = SummaryText.ValidationFailed;
    }
}

public sealed class CreateHouseholdEndpoint(IHouseholdService householdService)
    : Endpoint<CreateHouseholdRequest, HouseholdResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Households);
        Group<HouseholdsGroup>();
        Description(d => d.ProducesCreated<HouseholdResponse>());
    }

    public override async Task HandleAsync(CreateHouseholdRequest req, CancellationToken ct) =>
        await Send.CreatedOrProblemAsync(await householdService.CreateAsync(req, ct), household => household.Id, ct);
}
