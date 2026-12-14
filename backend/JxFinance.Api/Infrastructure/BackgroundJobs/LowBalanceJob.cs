using System.Globalization;
using JxFinance.Common.Notifications;
using JxFinance.Domain.Notifications;
using JxFinance.Endpoints.Accounts.GetCashFlowForecast;
using JxFinance.Endpoints.Accounts.Interfaces;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Infrastructure.BackgroundJobs;

public sealed class LowBalanceJob(
    IServiceScopeFactory scopeFactory,
    ILogger<LowBalanceJob> logger) : PeriodicJob(scopeFactory, logger)
{
    public const int LookAheadDays = 30;

    protected override string Name => "Low balance forecast scan";

    protected override JobSchedule Schedule => JobSchedule.Every(TimeSpan.FromHours(6));


    protected override Task RunAsync(IServiceProvider services, CancellationToken ct) =>
        ForEachActiveUserAsync(services, userId => ScanUserAsync(userId, ct), ct);

    private async Task ScanUserAsync(Guid userId, CancellationToken ct)
    {
        await using var scope = UserScope(userId);
        var services = scope.ServiceProvider;
        var forecast = await services.GetRequiredService<ICashFlowForecastService>().GetAsync(LookAheadDays, null, ct);
        var atRisk = forecast.Accounts
            .Where(account => account is { BelowZeroOn: not null, StartBalance: >= 0m })
            .ToList();
        if (atRisk.Count == 0)
        {
            return;
        }

        await services.GetRequiredService<INotificationScan>().RunAsync(
            AppLock.LowBalanceAlerts,
            async () =>
            {
                var accountIds = atRisk.Select(account => (Guid?)account.AccountId).ToList();
                var sent = await services.GetRequiredService<AppDbContext>().Notifications
                    .Where(n => n.Type == NotificationType.LowBalance && accountIds.Contains(n.RelatedId))
                    .Select(n => new { n.RelatedId, n.Payload })
                    .ToListAsync(ct);
                return [.. atRisk
                    .Where(a => !sent.Any(n => n.RelatedId == a.AccountId && n.Payload?.DueDate == a.BelowZeroOn))
                    .Select(account => Alert(userId, account))];
            },
            ct);
    }

    private static Notification Alert(Guid userId, AccountForecastResponse account) => new()
    {
        UserId = userId,
        Type = NotificationType.LowBalance,
        Title = account.AccountName,
        Payload = new NotificationPayload
        {
            DueDate = account.BelowZeroOn,
            Amount = account.LowestBalance.ToString("0.00", CultureInfo.InvariantCulture),
            Currency = account.Currency,
        },
        RelatedType = NotificationRelated.Account,
        RelatedId = account.AccountId,
        Channel = NotificationChannel.InApp,
    };
}
