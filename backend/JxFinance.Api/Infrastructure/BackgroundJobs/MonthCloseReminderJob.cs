using JxFinance.Common.Notifications;
using JxFinance.Common.Settings;
using JxFinance.Domain.Notifications;
using JxFinance.Infrastructure.Auth;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Infrastructure.BackgroundJobs;

public sealed class MonthCloseReminderJob(
    IServiceScopeFactory scopeFactory,
    IClock clock,
    ILogger<MonthCloseReminderJob> logger) : PeriodicJob(scopeFactory, logger)
{
    protected override string Name => "Month-end close reminder";

    protected override JobSchedule Schedule => JobSchedule.Cron("0 8 * * *");


    protected override async Task RunAsync(IServiceProvider services, CancellationToken ct)
    {
        if (ClosingMonth.On(clock.Today) is not (var month, _))
        {
            return;
        }

        await services.GetRequiredService<INotificationScan>().RunAsync(AppLock.MonthCloseReminders, () => PickAsync(services, month, ct), ct);
    }

    private static async Task<IReadOnlyCollection<Notification>> PickAsync(IServiceProvider services, DateOnly month, CancellationToken ct)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var store = services.GetRequiredService<IInstanceSettingsStore>();
        var stamping = services.GetRequiredService<IClock>();
        var stamped = stamping.StartOfDay(DateWindow.MonthOf(stamping.Today).Start);
        var closes = db.MonthCloses.IgnoreQueryFilters(QueryFilters.OwnerOnly);
        var reminders = db.Notifications.IgnoreQueryFilters()
            .Where(n => n.Type == NotificationType.MonthReadyToClose && n.CreatedAt >= stamped);

        var due = await db.Users
            .Where(AppUser.IsActive)
            .Where(u => closes.Any(c => c.UserId == u.Id)
                && !closes.Any(c => c.UserId == u.Id && c.Month == month)
                && !reminders.Any(n => n.UserId == u.Id))
            .Select(u => u.Id)
            .ToListAsync(ct);

        var language = store.Current.DefaultLanguage;
        return [.. due.Select(userId => new Notification
        {
            UserId = userId,
            Type = NotificationType.MonthReadyToClose,
            Title = NotificationTexts.MonthTitle(language, month),
            Payload = new NotificationPayload { Month = month },
            Channel = NotificationChannel.InApp,
        })];
    }
}
