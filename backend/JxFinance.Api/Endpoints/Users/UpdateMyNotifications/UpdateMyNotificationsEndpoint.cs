using FastEndpoints;
using JxFinance.Common;
using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Endpoints.Users.Interfaces;

namespace JxFinance.Endpoints.Users.UpdateMyNotifications;

public sealed class UpdateMyNotificationsEndpoint(IUserService userService)
    : Endpoint<UpdateMyNotificationsRequest, UserProfileResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Users + "/me/notifications/{channel}");
        Group<UsersGroup>();
        Throttle(hitLimit: 20, durationSeconds: 300);
        Description(d => d.Produces(429));
    }

    public override async Task HandleAsync(UpdateMyNotificationsRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await userService.UpdateOwnNotificationsAsync(req, ct), ct);
}
