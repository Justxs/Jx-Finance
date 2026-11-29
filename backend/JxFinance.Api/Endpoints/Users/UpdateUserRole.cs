using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Endpoints.Users.Interfaces;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Users.UpdateUserRole;

public sealed record UpdateUserRoleRequest(Guid Id, string Role);

public sealed class UpdateUserRoleValidator : Validator<UpdateUserRoleRequest>
{
    public UpdateUserRoleValidator()
    {
        RuleFor(r => r.Role).IsAppRole();
    }
}

public sealed class UpdateUserRoleSummary : Summary<UpdateUserRoleEndpoint, UpdateUserRoleRequest>
{
    public UpdateUserRoleSummary()
    {
        Summary = "Change a user role";
        Description = "Promotes a user to administrator or demotes them to member. You cannot demote "
            + "yourself, and the last active administrator cannot be demoted, so an instance is never left "
            + "without one. Role changes and deactivations are applied one at a time, so two administrators "
            + "demoting each other at the same moment cannot both succeed. Administrators only.";
        ExampleRequest = new UpdateUserRoleRequest(Guid.Empty, AppRoles.Admin);
        Params["id"] = "The user id. Takes precedence over the id in the body.";
        RequestParam(r => r.Role, "Admin or Member.");
        Responses[200] = "The updated profile.";
        Responses[400] = "Unknown role.";
        Responses[403] = "The signed-in user is not an administrator, is the target, or the change would leave no active administrator.";
        Responses[404] = "No such user.";
    }
}

public sealed class UpdateUserRoleEndpoint(IUserService userService)
    : Endpoint<UpdateUserRoleRequest, UserProfileResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Users + "/{id}/role");
        Group<UsersGroup>();
        Roles(AppRoles.Admin);
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateUserRoleRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await userService.ChangeRoleAsync(req, ct), ct);
}
