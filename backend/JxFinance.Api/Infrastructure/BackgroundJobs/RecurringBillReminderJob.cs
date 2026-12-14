using JxFinance.Common.Notifications;
using JxFinance.Domain.Notifications;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Infrastructure.BackgroundJobs;

public sealed class RecurringBillReminderJob(
    IServiceScopeFactory scopeFactory,
    ILogger<RecurringBillReminderJob> logger) : PeriodicJob(scopeFactory, logger)
{
    protected override string Name => "Recurring bill reminder scan";

    protected override JobSchedule Schedule => JobSchedule.Every(TimeSpan.FromMinutes(15));


    protected override Task RunAsync(IServiceProvider services, CancellationToken ct) =>
        services.GetRequiredService<INotificationScan>().RunAsync(AppLock.RecurringBillReminders, () => PickAsync(services, ct), ct);

    private static async Task<IReadOnlyCollection<Notification>> PickAsync(IServiceProvider services, CancellationToken ct)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var clock = services.GetRequiredService<IClock>();
        var today = clock.Today;
        var todayStartUtc = clock.StartOfDay(today);

        var dueBills = await db.RecurringBills
            .IgnoreQueryFilters(QueryFilters.OwnerOnly)
            .Where(b => b.IsActive && b.NextDueDate <= today.AddDays(b.RemindDaysBefore))
            .ToListAsync(ct);
        if (dueBills.Count == 0)
        {
            return [];
        }

        var billIds = dueBills.Select(b => (Guid?)b.Id.Value).ToList();
        var remindedToday = await db.Notifications
            .IgnoreQueryFilters(QueryFilters.OwnerOnly)
            .Where(n => n.RelatedType == NotificationRelated.RecurringBill
                && billIds.Contains(n.RelatedId)
                && n.CreatedAt >= todayStartUtc)
            .Select(n => n.RelatedId!.Value)
            .ToHashSetAsync(ct);

        return [.. dueBills
            .Where(bill => !remindedToday.Contains(bill.Id.Value))
            .Select(bill => new Notification
            {
                UserId = bill.UserId,
                Type = NotificationType.BillDue,
                Title = bill.Name,
                Payload = new NotificationPayload { DueDate = bill.NextDueDate, Shape = bill.Shape },
                RelatedType = NotificationRelated.RecurringBill,
                RelatedId = bill.Id.Value,
                Channel = NotificationChannel.InApp,
            })];
    }
}
