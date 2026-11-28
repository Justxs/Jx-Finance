using FastEndpoints;
using JxFinance.Domain.Notifications;

namespace JxFinance.Endpoints.Users.UpdateMyNotifications;

public sealed class UpdateMyNotificationsSummary
    : Summary<UpdateMyNotificationsEndpoint, UpdateMyNotificationsRequest>
{
    public UpdateMyNotificationsSummary()
    {
        Summary = "Choose which notifications reach you on a channel";
        Description = "Replaces the list of notification kinds of yours that are also sent on one channel: email to "
            + "your address, or a message in the installation's Discord channel or Telegram group with your name in "
            + "front. Every in-app notification of a chosen kind then queues one message on that channel, at most "
            + "once per kind, subject and day. Nothing is sent while the channel is not set up and switched on by an "
            + "administrator, and no email is sent while your address is not confirmed. The Discord channel and the "
            + "Telegram group are shared: everyone in them sees what you tick. An empty list is allowed and sends "
            + "nothing on that channel; account mail such as password reset links does not depend on it.";
        ExampleRequest = new UpdateMyNotificationsRequest(
            NotificationDelivery.Email,
            [NotificationType.BillDue, NotificationType.BudgetExceeded]);
        Params["channel"] = "The channel: email, discord or telegram.";
        Responses[200] = "Your profile with the saved list of notification kinds for that channel.";
        Responses[400] = "Validation failed.";
        Responses[429] = "Too many changes from this client; wait and retry.";
    }
}
