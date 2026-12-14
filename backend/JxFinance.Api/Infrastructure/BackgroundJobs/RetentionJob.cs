using JxFinance.Domain.Audit;
using JxFinance.Domain.Imports;
using JxFinance.Domain.Notifications;
using JxFinance.Domain.Receipts;
using JxFinance.Domain.Trash;
using JxFinance.Infrastructure.Attachments;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Infrastructure.BackgroundJobs;

public sealed class RetentionJob(IServiceScopeFactory scopes, ILogger<RetentionJob> logger)
    : PeriodicJob(scopes, logger)
{
    protected override string Name => "Retention";

    protected override JobSchedule Schedule => JobSchedule.Cron("0 3 * * *");

    protected override async Task RunAsync(IServiceProvider services, CancellationToken ct)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var files = services.GetRequiredService<IAttachmentStore>();
        var now = services.GetRequiredService<IClock>().UtcNow;

        await StepAsync("audit log", async () =>
        {
            var events = await Retention.PruneAuditEventsAsync(db, now, ct);
            if (events > 0)
            {
                Logger.AuditEventsPruned(events, AuditEvent.RetentionDays);
            }
        });

        await StepAsync("read notifications", async () =>
        {
            var notifications = await Retention.PruneReadNotificationsAsync(db, now, ct);
            if (notifications > 0)
            {
                Logger.ReadNotificationsPruned(notifications, Notification.ReadRetentionDays);
            }
        });

        await StepAsync("sessions", async () =>
        {
            var sessions = await Retention.PruneSessionsAsync(db, now, ct);
            if (sessions > 0)
            {
                Logger.SessionsDeleted(sessions);
            }
        });

        await StepAsync("API tokens", async () =>
        {
            var tokens = await Retention.PruneApiTokensAsync(db, now, ct);
            if (tokens > 0)
            {
                Logger.ApiTokensDeleted(tokens);
            }
        });

        await StepAsync("API retry keys", async () =>
        {
            var keys = await Retention.PruneIdempotencyKeysAsync(db, now, ct);
            if (keys > 0)
            {
                Logger.RetryKeysDeleted(keys);
            }
        });

        await StepAsync("import inbox", async () =>
        {
            var inbox = await Retention.PruneImportInboxAsync(db, now, ct);
            if (inbox > 0)
            {
                Logger.InboxFilesRemoved(inbox, ImportInboxFile.KeptDays);
            }
        });

        await StepAsync("deleted records", async () =>
        {
            var records = await Retention.PurgeDeletedAsync(db, files, now, ct);
            if (records > 0)
            {
                Logger.DeletedRecordsPurged(records, DeletionEntry.RetentionDays);
            }
        });

        var cutoff = DeletionEntry.WindowStart(now);

        await StepAsync("attachments", async () =>
        {
            var expired = await Retention.DeleteAttachmentsAsync(
                db,
                files,
                db.TransactionAttachments
                    .IgnoreQueryFilters()
                    .Where(a => (a.IsDeleted && a.UpdatedAt < cutoff)
                        || db.Transactions.IgnoreQueryFilters().Any(t => t.Id == a.TransactionId && t.IsDeleted && t.UpdatedAt < cutoff)),
                ct);
            if (expired > 0)
            {
                Logger.DeletedAttachmentsPurged(expired, DeletionEntry.RetentionDays);
            }
        });

        await StepAsync("orphan files", async () =>
        {
            var known = (await db.TransactionAttachments
                .IgnoreQueryFilters()
                .Select(a => a.Id)
                .ToListAsync(ct))
                .Select(id => id.Value)
                .ToHashSet();
            var orphans = files.RemoveOrphans(known);
            if (orphans > 0)
            {
                Logger.OrphanAttachmentFilesRemoved(orphans);
            }
        });

        await StepAsync("receipt readings", async () =>
        {
            var readingCutoff = now - ReceiptReading.UnattachedLifetime;
            var readings = await Retention.PurgeAsync(
                db.ReceiptReadings
                    .IgnoreQueryFilters()
                    .Where(r => r.CreatedAt < readingCutoff
                        && (r.Status != ReceiptReadingStatus.Read
                            || !db.TransactionAttachments.IgnoreQueryFilters().Any(a => a.Sha256 == r.Sha256))),
                ct);
            if (readings > 0)
            {
                Logger.ReceiptReadingsRemoved(readings);
            }
        });

        await StepAsync("trash entries", async () =>
        {
            var entries = await Retention.PruneDeletionEntriesAsync(db, now, ct);
            if (entries > 0)
            {
                Logger.TrashEntriesPruned(entries, DeletionEntry.RetentionDays);
            }
        });
    }

    private async Task StepAsync(string step, Func<Task> work)
    {
        try
        {
            await work();
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            Logger.JobStepFailed(ex, Name, step);
        }
    }
}
