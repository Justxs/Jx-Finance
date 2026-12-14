using JxFinance.Domain.Notifications;
using JxFinance.Infrastructure.Data;

namespace JxFinance.Common.Notifications;

[RegisterService<INotificationScan>(LifeTime.Scoped)]
public sealed class NotificationScan(AppDbContext db, INotificationPublisher publisher) : INotificationScan
{
    public async Task RunAsync(
        AppLock scanLock,
        Func<Task<IReadOnlyCollection<Notification>>> pick,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginLockedAsync(scanLock, cancellationToken);
        var notifications = await pick();
        if (notifications.Count == 0)
        {
            return;
        }

        await publisher.PublishAllAsync(notifications, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }
}
