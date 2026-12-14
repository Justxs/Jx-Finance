using JxFinance.Common.Notifications;
using JxFinance.Common.SettleUp;
using JxFinance.Domain.Budgets;
using JxFinance.Domain.Categories;
using JxFinance.Domain.Notifications;
using JxFinance.Domain.Tags;
using JxFinance.Endpoints.Budgets.Interfaces;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Infrastructure.BackgroundJobs;

public sealed class BudgetAlertJob(
    IServiceScopeFactory scopeFactory,
    ILogger<BudgetAlertJob> logger) : PeriodicJob(scopeFactory, logger)
{
    private static readonly (int Percent, NotificationType Type)[] Thresholds =
    [
        (80, NotificationType.BudgetWarning),
        (100, NotificationType.BudgetExceeded),
    ];

    protected override string Name => "Budget alert scan";

    protected override JobSchedule Schedule => JobSchedule.Every(TimeSpan.FromHours(1));


    protected override Task RunAsync(IServiceProvider services, CancellationToken ct) =>
        ForEachActiveUserAsync(services, userId => ScanUserAsync(userId, ct), ct);

    private async Task ScanUserAsync(Guid userId, CancellationToken ct)
    {
        await using var scope = UserScope(userId);
        var services = scope.ServiceProvider;
        var clock = services.GetRequiredService<IClock>();
        var db = services.GetRequiredService<AppDbContext>();

        var budgets = await db.Budgets.ToListAsync(ct);
        if (budgets.Count == 0)
        {
            return;
        }

        var usage = await services.GetRequiredService<IBudgetUsageCalculator>().CalculateAsync(budgets, clock.Today, SpendingShare.Full, ct);
        var categories = await db.Categories.ToDictionaryAsync(c => c.Id, c => c.Name, ct);
        var tags = await db.Tags.ToDictionaryAsync(t => t.Id, t => t.Name, ct);
        await services.GetRequiredService<INotificationScan>().RunAsync(
            AppLock.BudgetAlerts,
            async () =>
            {
                var since = clock.StartOfDay(usage.Values.Min(u => u.Window.Start));
                var sent = await db.Notifications
                    .Where(n => n.RelatedType == NotificationRelated.Budget && n.CreatedAt >= since)
                    .Select(n => new { n.Type, n.RelatedId, n.CreatedAt })
                    .ToListAsync(ct);
                return [.. budgets.SelectMany(budget =>
                {
                    var window = usage[budget.Id];
                    var windowStart = clock.StartOfDay(window.Window.Start);
                    var effectiveLimit = budget.LimitAmount.Amount + window.Carried;
                    return Thresholds
                        .Where(threshold => Reached(window.Spent, effectiveLimit, threshold.Percent)
                            && !sent.Any(n => n.Type == threshold.Type && n.RelatedId == budget.Id.Value && n.CreatedAt >= windowStart))
                        .Select(threshold => Alert(userId, budget, threshold.Percent, threshold.Type, categories, tags));
                })];
            },
            ct);
    }

    private static Notification Alert(
        Guid userId,
        Budget budget,
        int percent,
        NotificationType type,
        IReadOnlyDictionary<CategoryId, string> categories,
        IReadOnlyDictionary<TagId, string> tags) => new()
        {
            UserId = userId,
            Type = type,
            Title = (budget.TagId is { } tagId
            ? tags.GetValueOrDefault(tagId)
            : categories.GetValueOrDefault(budget.CategoryId!.Value)) ?? "Unknown",
            Payload = new NotificationPayload { ThresholdPercent = percent, Period = budget.Period },
            RelatedType = NotificationRelated.Budget,
            RelatedId = budget.Id.Value,
            Channel = NotificationChannel.InApp,
        };

    private static bool Reached(decimal spent, decimal effectiveLimit, int percent) =>
        effectiveLimit > 0m ? spent * 100m >= effectiveLimit * percent : spent > 0m;
}
