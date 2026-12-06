using JxFinance.Common.Email;
using JxFinance.Domain.Email;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Infrastructure.BackgroundJobs;

public sealed class EmailOutboxJob(
    IServiceScopeFactory scopeFactory,
    ILogger<EmailOutboxJob> logger) : PeriodicJob(scopeFactory, logger)
{
    public const int KeepDays = 7;
    public const int BatchSize = 20;

    protected override string Name => "Email outbox drain";

    protected override JobSchedule Schedule => JobSchedule.Every(TimeSpan.FromMinutes(1));

    protected override async Task RunAsync(IServiceProvider services, CancellationToken ct)
    {
        var delivery = services.GetRequiredService<IEmailDelivery>();
        var db = services.GetRequiredService<AppDbContext>();
        var clock = services.GetRequiredService<IClock>();
        await PruneAsync(db, clock, ct);
        if (!delivery.IsConfigured)
        {
            return;
        }

        var now = clock.UtcNow;
        List<EmailMessage> due;
        await using (var transaction = await db.Database.BeginTransactionAsync(ct))
        {
            await db.Database.LockAsync(AppLock.EmailOutbox, ct);
            due = await db.EmailMessages
                .Due(now)
                .OrderBy(m => m.CreatedAt)
                .Take(BatchSize)
                .ToListAsync(ct);
            due.ForEach(message => message.Claim(now));

            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }

        try
        {
            foreach (var message in due)
            {
                await SendAsync(delivery, clock, message, ct);
            }
        }
        finally
        {
            await db.SaveChangesAsync(CancellationToken.None);
        }
    }

    private async Task SendAsync(IEmailDelivery delivery, IClock clock, EmailMessage message, CancellationToken ct)
    {
        try
        {
            var result = await delivery.SendAsync(
                new OutgoingEmail(message.ToAddress, message.ToName, message.Subject, message.Body),
                ct);
            if (result.IsSuccess)
            {
                message.SentAt = clock.UtcNow;
                message.LastError = null;
            }
            else
            {
                message.LastError = TextLimit.Cut(result.ErrorMessage!, OutboxMessage.ErrorMaxLength);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException || !ct.IsCancellationRequested)
        {
            message.LastError = TextLimit.Cut(ex.Message, OutboxMessage.ErrorMaxLength);
            logger.EmailSendFailed(ex, message.Kind, message.Id);
        }

        if (message.IsGivenUp)
        {
            logger.EmailGivenUp(message.Kind, message.Id, message.Attempts, message.LastError);
        }
    }

    private static async Task PruneAsync(AppDbContext db, IClock clock, CancellationToken ct)
    {
        var cutoff = clock.UtcNow.AddDays(-KeepDays);
        await db.EmailMessages
            .Where(m => (m.SentAt != null && m.SentAt < cutoff)
                || (m.Attempts >= OutboxMessage.MaxAttempts && m.CreatedAt < cutoff))
            .ExecuteDeleteAsync(ct);
    }
}
