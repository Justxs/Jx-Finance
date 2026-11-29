using JxFinance.Endpoints.Users.Interfaces;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Users.ReactivateUser;

public sealed class ReactivateUserSummary : Summary<ReactivateUserEndpoint>
{
    public ReactivateUserSummary()
    {
        Summary = "Reactivate a deactivated user";
        Description = "Lifts the deactivation set by the deactivate operation and clears the failed sign-in "
            + "counter, so the user can sign in again with the password they had. Sessions from before the "
            + "deactivation stay revoked. Calling it for a user who is already active changes nothing and "
            + "still answers 204, so it is safe to repeat. Administrators only.";
        Params["id"] = "The user id.";
        Responses[204] = "The account is active.";
        Responses[403] = "The signed-in user is not an administrator.";
        Responses[404] = "No such user.";
    }
}

public sealed class ReactivateUserEndpoint(IUserService userService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Post(ApiRoutes.Users + "/{id}/reactivate");
        Group<UsersGroup>();
        Roles(AppRoles.Admin);
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await userService.ReactivateAsync(Route<Guid>("id"), ct), ct);
}
