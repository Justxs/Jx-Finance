using JxFinance.Common.Notifications;
using JxFinance.Common.Settings;
using JxFinance.Common.Unusual;
using JxFinance.Domain.Accounts;
using JxFinance.Domain.Categories;
using JxFinance.Domain.Notifications;
using JxFinance.Domain.Transactions;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Infrastructure.BackgroundJobs;

public sealed class UnusualAmountJob(
    IServiceScopeFactory scopeFactory,
    ILogger<UnusualAmountJob> logger) : PeriodicJob(scopeFactory, logger)
{
    public const int PageSize = 500;
    public const int MaxPagesPerRun = 40;
    public const int NotifyWithinDays = 45;
    public const int SummaryAbove = 3;

    protected override string Name => "Unusual amount scan";

    protected override JobSchedule Schedule => JobSchedule.Every(TimeSpan.FromMinutes(15));


    protected override async Task RunAsync(IServiceProvider services, CancellationToken ct)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var clock = services.GetRequiredService<IClock>();
        var settings = services.GetRequiredService<IInstanceSettingsStore>().Current;

        await using var transaction = await db.Database.BeginLockedAsync(AppLock.UnusualAmounts, ct);

        var backfillStart = await db.Transactions.IgnoreQueryFilters().MinAsync(t => t.UnusualCheckedAt, ct);
        var pass = new Pass(
            db,
            services.GetRequiredService<IPriceRiseDetector>(),
            clock.UtcNow,
            clock.Today.AddDays(-NotifyWithinDays),
            backfillStart);

        for (var page = 0; page < MaxPagesPerRun; page++)
        {
            var rows = await UncheckedAsync(db, ct);
            if (rows.Count == 0)
            {
                break;
            }

            foreach (var owner in rows.GroupBy(row => row.OwnerId))
            {
                await using var ownerScope = UserScope(owner.Key);
                var candidates = owner
                    .Select(row => new UnusualCandidate(
                        row.AccountId,
                        row.CategoryId,
                        row.Date,
                        row.ReportingAmount,
                        row.PayeeKey))
                    .ToList();
                var verdicts = await ownerScope.ServiceProvider.GetRequiredService<IUnusualAmountService>().EvaluateAsync(candidates, ct);
                await pass.StoreAsync([.. owner], verdicts, ct);
            }

            await pass.ComparePricesAsync(rows, ct);
        }

        await PublishAsync(db, services, pass, settings.ReportingCurrency, ct);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
    }

    private static Task<List<PageRow>> UncheckedAsync(AppDbContext db, CancellationToken ct) =>
        (from t in db.Transactions.IgnoreQueryFilters(QueryFilters.OwnerOnly)
         join a in db.Accounts.IgnoreQueryFilters(QueryFilters.OwnerOnly) on t.AccountId equals a.Id
         where t.UnusualCheckedAt == null && t.Type == FlowType.Expense && !t.IsSplit
         orderby t.Date, t.Id
         select new PageRow(
             t.Id,
             a.UserId,
             t.AccountId,
             t.CategoryId,
             t.Date,
             t.ReportingAmount,
             t.Amount.Amount,
             t.Amount.Currency,
             t.Description,
             t.PayeeKey,
             t.Unusual != null,
             t.UnusualDismissedAt != null,
             t.UpdatedAt))
        .Take(PageSize)
        .ToListAsync(ct);

    private static async Task PublishAsync(
        AppDbContext db,
        IServiceProvider services,
        Pass pass,
        Currency reportingCurrency,
        CancellationToken ct)
    {
        var flaggedIds = pass.Flagged.Select(f => (Guid?)f.Row.Id.Value).ToList();
        var alreadyFlagged = await db.Notifications
            .IgnoreQueryFilters(QueryFilters.OwnerOnly)
            .Where(n => n.Type == NotificationType.UnusualAmount && flaggedIds.Contains(n.RelatedId))
            .Select(n => n.RelatedId!.Value)
            .ToHashSetAsync(ct);
        var flagged = pass.Flagged.Where(f => !alreadyFlagged.Contains(f.Row.Id.Value)).ToList();

        var rises = await services.GetRequiredService<IPriceRiseDetector>().NotificationsAsync(pass.Rises, ct);

        IReadOnlyCollection<Notification> notifications =
        [
            .. flagged
                .GroupBy(f => f.Row.OwnerId)
                .SelectMany(owner => owner.Count() > SummaryAbove
                    ? [Summary(owner.Key, [.. owner])]
                    : owner.Select(item => Flag(item, reportingCurrency))),
            .. rises,
        ];
        await services.GetRequiredService<INotificationPublisher>().PublishAllAsync(notifications, ct);
    }

    private static Notification Flag(FlaggedRow item, Currency reportingCurrency) => new()
    {
        UserId = item.Row.OwnerId,
        Type = NotificationType.UnusualAmount,
        Title = NotificationFields.Title(item.Row.Description),
        Payload = new NotificationPayload
        {
            TransactionId = item.Row.Id.Value,
            Amount = NotificationFields.Amount(item.Row.ReportingAmount),
            TypicalAmount = NotificationFields.Amount(item.Verdict.TypicalAmount),
            Factor = item.Verdict.Factor,
            Currency = reportingCurrency,
        },
        RelatedType = NotificationRelated.Transaction,
        RelatedId = item.Row.Id.Value,
    };

    private static Notification Summary(Guid ownerId, List<FlaggedRow> items)
    {
        var names = items.Select(i => i.Row.Description).OfType<string>().Distinct().Take(3).ToList();
        return new Notification
        {
            UserId = ownerId,
            Type = NotificationType.UnusualAmounts,
            Title = NotificationFields.Title(string.Join(", ", names) + (items.Count > names.Count && names.Count > 0 ? "…" : string.Empty)),
            Payload = new NotificationPayload { Count = items.Count },
        };
    }

    private sealed class Pass(
        AppDbContext db,
        IPriceRiseDetector priceRises,
        DateTimeOffset now,
        DateOnly notifyFrom,
        DateTimeOffset? backfillStart)
    {
        public List<FlaggedRow> Flagged { get; } = [];

        public List<PriceRise> Rises { get; } = [];

        public async Task StoreAsync(List<PageRow> rows, IReadOnlyList<UnusualVerdict?> verdicts, CancellationToken ct)
        {
            var ids = rows.Select(r => r.Id.Value).ToArray();
            var updatedAts = rows.Select(r => r.UpdatedAt).ToArray();
            var bases = verdicts.Select(v => v?.Basis.ToString()).ToArray();
            var typicals = verdicts.Select(v => v?.TypicalAmount).ToArray();
            var factors = verdicts.Select(v => v?.Factor).ToArray();
            var samples = verdicts.Select(v => v?.SampleSize).ToArray();
            var stored = (await db.Database.SqlQuery<Guid>(
                    $"""
                    UPDATE "Transactions" AS t
                    SET "UnusualCheckedAt" = {now},
                        "UnusualBasis" = v.basis,
                        "UnusualTypicalAmount" = v.typical,
                        "UnusualFactor" = v.factor,
                        "UnusualSampleSize" = v.sample
                    FROM unnest({ids}, {updatedAts}, {bases}, {typicals}, {factors}, {samples})
                        AS v(id, updated_at, basis, typical, factor, sample)
                    WHERE t."Id" = v.id AND t."UpdatedAt" = v.updated_at
                    RETURNING t."Id" AS "Value"
                    """)
                .ToListAsync(ct))
                .ToHashSet();

            for (var index = 0; index < rows.Count; index++)
            {
                var row = rows[index];
                if (stored.Contains(row.Id.Value) && verdicts[index] is { } verdict && Notifies(row) && !row.WasFlagged && !row.Dismissed)
                {
                    Flagged.Add(new FlaggedRow(row, verdict));
                }
            }
        }

        public async Task ComparePricesAsync(List<PageRow> rows, CancellationToken ct)
        {
            var charges = rows
                .Where(row => Notifies(row) && row.Description != null && row.Amount > 0)
                .Select(row => new BankCharge(
                    row.Id.Value,
                    row.AccountId,
                    row.Date,
                    row.Amount,
                    row.Currency,
                    row.PayeeKey!))
                .ToList();
            Rises.AddRange(await priceRises.FindAsync(charges, ct));
        }

        private bool Notifies(PageRow row) => row.UpdatedAt > backfillStart && row.Date >= notifyFrom;
    }

    private sealed record PageRow(
        TransactionId Id,
        Guid OwnerId,
        AccountId AccountId,
        CategoryId? CategoryId,
        DateOnly Date,
        decimal ReportingAmount,
        decimal Amount,
        Currency Currency,
        string? Description,
        string? PayeeKey,
        bool WasFlagged,
        bool Dismissed,
        DateTimeOffset UpdatedAt);

    private sealed record FlaggedRow(PageRow Row, UnusualVerdict Verdict);
}
