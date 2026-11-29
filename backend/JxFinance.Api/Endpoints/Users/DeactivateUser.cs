using JxFinance.Endpoints.Users.Interfaces;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Users.DeactivateUser;

public sealed class DeactivateUserSummary : Summary<DeactivateUserEndpoint>
{
    public DeactivateUserSummary()
    {
        Summary = "Deactivate a user";
        Description = "Locks the account out instead of deleting it, so the transactions and households "
            + "it touched stay intact. Existing sessions are rejected on their next request and every personal API "
            + "token of the user is deleted. You cannot "
            + "deactivate yourself, and the last active administrator cannot be deactivated, so an instance "
            + "is never left without one. Administrators only.";
        Params["id"] = "The user id.";
        Responses[204] = "The account is deactivated.";
        Responses[403] = "The signed-in user is not an administrator or is the target, or the change would leave no active administrator.";
        Responses[404] = "No such user.";
    }
}

public sealed class DeactivateUserEndpoint(IUserService userService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Post(ApiRoutes.Users + "/{id}/deactivate");
        Group<UsersGroup>();
        Roles(AppRoles.Admin);
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await userService.DeactivateAsync(Route<Guid>("id"), ct), ct);
}
