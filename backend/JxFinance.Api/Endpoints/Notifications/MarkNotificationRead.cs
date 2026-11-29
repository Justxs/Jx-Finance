using JxFinance.Endpoints.Notifications.Interfaces;

namespace JxFinance.Endpoints.Notifications.MarkNotificationRead;

public sealed class MarkNotificationReadSummary : Summary<MarkNotificationReadEndpoint>
{
    public MarkNotificationReadSummary()
    {
        Summary = "Mark one notification read";
        Description = "Marks a single notification as read. Marking an already read notification again "
            + "changes nothing and still answers 204.";
        Params["id"] = "The notification id.";
        Responses[204] = "The notification is marked read.";
        Responses[404] = "No such notification belongs to the signed-in user.";
    }
}

public sealed class MarkNotificationReadEndpoint(INotificationService notificationService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Patch(ApiRoutes.Notifications + "/{id}/read");
        Group<NotificationsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await notificationService.MarkReadAsync(Route<Guid>("id"), ct), ct);
}
