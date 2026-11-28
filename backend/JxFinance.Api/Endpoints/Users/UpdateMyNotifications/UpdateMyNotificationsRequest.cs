using JxFinance.Domain.Notifications;

namespace JxFinance.Endpoints.Users.UpdateMyNotifications;

public sealed record UpdateMyNotificationsRequest(NotificationDelivery Channel, IReadOnlyList<NotificationType> Types);
