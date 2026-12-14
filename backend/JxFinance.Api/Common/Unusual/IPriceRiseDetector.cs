using JxFinance.Domain.Notifications;

namespace JxFinance.Common.Unusual;

public interface IPriceRiseDetector
{
    Task<IReadOnlyList<PriceRise>> FindAsync(IReadOnlyList<BankCharge> charges, CancellationToken cancellationToken);

    Task<IReadOnlyList<Notification>> NotificationsAsync(IReadOnlyList<PriceRise> rises, CancellationToken cancellationToken);
}
