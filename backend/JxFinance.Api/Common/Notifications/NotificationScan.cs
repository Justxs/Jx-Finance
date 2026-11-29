using JxFinance.Domain.Notifications;
using JxFinance.Infrastructure.Data;

namespace JxFinance.Common.Notifications;

public static class NotificationScan
{
    public static async Task RunAsync(
        IServiceProvider services,
        AppLock scanLock,
        Func<Task<IReadOnlyCollection<Notification>>> pick,
        CancellationToken cancellationToken)
    {
        var db = services.GetRequiredService<AppDbContext>();
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.LockAsync(scanLock, cancellationToken);
        var notifications = await pick();
        if (notifications.Count == 0)
        {
            return;
        }

        await services.GetRequiredService<INotificationPublisher>().PublishAllAsync(notifications, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }
}
