using System.Text.Json.Serialization;
using JxFinance.Domain.Households;
using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.UpdateMemberRole;

public sealed record UpdateMemberRoleRequest(Guid Id, Guid UserId, [property: JsonRequired] HouseholdRole Role);

public sealed class UpdateMemberRoleValidator : Validator<UpdateMemberRoleRequest>
{
    public UpdateMemberRoleValidator()
    {
        RuleFor(r => r.Role).IsKnownEnum();
    }
}

public sealed class UpdateMemberRoleSummary : Summary<UpdateMemberRoleEndpoint, UpdateMemberRoleRequest>
{
    public UpdateMemberRoleSummary()
    {
        Summary = "Change a member role";
        Description = "Promotes a member to owner or demotes an owner to member. The last owner cannot "
            + "be demoted, so a household is never left without someone who can manage it.";
        ExampleRequest = new UpdateMemberRoleRequest(Guid.Empty, Guid.Empty, HouseholdRole.Owner);
        Params["id"] = HouseholdSummaryText.Id;
        Params["userId"] = "The id of the member whose role changes.";
        Responses[200] = "The household with the updated roles.";
        Responses[400] = "That user is not a member, or the change would leave no owner.";
        Responses[403] = HouseholdSummaryText.NotOwner;
        Responses[404] = HouseholdSummaryText.NotFound;
    }
}

public sealed class UpdateMemberRoleEndpoint(IHouseholdService householdService)
    : Endpoint<UpdateMemberRoleRequest, HouseholdResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Households + "/{id}/members/{userId}");
        Group<HouseholdsGroup>();
        Description(d => d.ProducesProblemDetails(403).ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateMemberRoleRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await householdService.UpdateMemberRoleAsync(req, ct), ct);
}
