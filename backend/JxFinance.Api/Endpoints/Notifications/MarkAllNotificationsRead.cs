using JxFinance.Endpoints.Notifications.Interfaces;

namespace JxFinance.Endpoints.Notifications.MarkAllNotificationsRead;

public sealed class MarkAllNotificationsReadSummary : Summary<MarkAllNotificationsReadEndpoint>
{
    public MarkAllNotificationsReadSummary()
    {
        Summary = "Mark every notification read";
        Description = "Clears the unread badge by marking all of your notifications read at once.";
        Responses[204] = "Every notification is marked read.";
    }
}

public sealed class MarkAllNotificationsReadEndpoint(INotificationService notificationService)
    : EndpointWithoutRequest
{
    public override void Configure()
    {
        Post(ApiRoutes.Notifications + "/read-all");
        Group<NotificationsGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        await notificationService.MarkAllReadAsync(ct);
        await Send.NoContentAsync(ct);
    }
}
