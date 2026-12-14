using JxFinance.Domain.Notifications;

namespace JxFinance.Common.Notifications;

public interface INotificationScan
{
    Task RunAsync(
        AppLock scanLock,
        Func<Task<IReadOnlyCollection<Notification>>> pick,
        CancellationToken cancellationToken);
}
