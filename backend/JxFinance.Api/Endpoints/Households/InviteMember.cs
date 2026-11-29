using System.Text.Json.Serialization;
using JxFinance.Domain.Households;
using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.InviteMember;

public sealed record InviteMemberRequest(Guid Id, string Email, [property: JsonRequired] HouseholdRole Role);

public sealed class InviteMemberValidator : Validator<InviteMemberRequest>
{
    public InviteMemberValidator()
    {
        RuleFor(r => r.Email).IsEmailAddress();
        RuleFor(r => r.Role).IsKnownEnum();
    }
}

public sealed class InviteMemberSummary : Summary<InviteMemberEndpoint, InviteMemberRequest>
{
    public InviteMemberSummary()
    {
        Summary = "Invite a member";
        Description = "Invites an email address to the household with the role they get on accepting. Nobody joins until the person "
            + "signed in with that address accepts on their Households page, so the household sees none of "
            + "their data and they see none of the household's before then. The answer is the same whether "
            + "or not a user has that address, so an invitation never tells the owner who has an account.";
        ExampleRequest = new InviteMemberRequest(Guid.Empty, "partner@example.com", HouseholdRole.Member);
        Params["id"] = "The household id. Takes precedence over the id in the body.";
        RequestParam(r => r.Email, "The email address to invite.");
        RequestParam(r => r.Role, "Owner may manage the household and its members; Member may not.");
        Responses[200] = "The household with the new invitation among its pending invitations.";
        Responses[403] = HouseholdSummaryText.NotOwner;
        Responses[404] = HouseholdSummaryText.NotFound;
        Responses[409] = "That address belongs to a member already, or has an open invitation.";
    }
}

public sealed class InviteMemberEndpoint(IHouseholdService householdService)
    : Endpoint<InviteMemberRequest, HouseholdResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Households + "/{id}/invitations");
        Group<HouseholdsGroup>();
        Description(d => d.ProducesProblemDetails(403).ProducesProblemDetails(404).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(InviteMemberRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await householdService.InviteAsync(req, ct), ct);
}
