using FluentValidation;
using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Endpoints.Users.Interfaces;

namespace JxFinance.Endpoints.Users.UpdateMyDigestScopes;

public sealed record UpdateMyDigestScopesRequest(bool Everything, IReadOnlyList<Guid> HouseholdIds);

public sealed class UpdateMyDigestScopesValidator : Validator<UpdateMyDigestScopesRequest>
{
    public UpdateMyDigestScopesValidator()
    {
        RuleFor(r => r.HouseholdIds).IsPresent();
        RuleFor(r => r.HouseholdIds)
            .Must(ids => ids is null || ids.Distinct().Count() == ids.Count)
            .WithErrorCode(ErrorCodes.CollectionInvalidSize)
            .WithMessage("Each household can be listed once.");
    }
}

public sealed class UpdateMyDigestScopesSummary : Summary<UpdateMyDigestScopesEndpoint, UpdateMyDigestScopesRequest>
{
    public UpdateMyDigestScopesSummary()
    {
        Summary = "Choose which scopes get a monthly digest";
        Description = "Replaces the scopes your monthly digest covers, for email, Discord and Telegram alike: everything, the "
            + "default, which is your own records and everything shared into any of your households, and each "
            + "household listed, whose digest reads the month as the dashboard does with that household picked. Each "
            + "chosen scope is its own message. The digest is still sent only when you tick it for email, Discord or Telegram, "
            + "and nothing is sent when no scope is chosen.";
        ExampleRequest = new UpdateMyDigestScopesRequest(true, [Guid.Parse("8d3c1e52-7a1f-4f53-9f2a-1b6c4e0d9a10")]);
        Responses[200] = "Your profile with the saved digest scopes.";
        Responses[400] = "Validation failed: a household is listed twice (collection.invalidSize) or you are not a member of it (household.notMember).";
        Responses[429] = "Too many changes from this client; wait and retry.";
    }
}

public sealed class UpdateMyDigestScopesEndpoint(IUserService userService)
    : Endpoint<UpdateMyDigestScopesRequest, UserProfileResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Users + "/me/digest-scopes");
        Group<UsersGroup>();
        Throttle(hitLimit: 20, durationSeconds: 300);
        Description(d => d.Produces(429));
    }

    public override async Task HandleAsync(UpdateMyDigestScopesRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await userService.UpdateOwnDigestScopesAsync(req, ct), ct);
}
