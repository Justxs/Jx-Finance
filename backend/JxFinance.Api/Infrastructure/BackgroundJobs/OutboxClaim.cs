using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Infrastructure.BackgroundJobs;

public static class OutboxClaim
{
    public static async Task<List<T>> ClaimAsync<T>(
        AppDbContext db,
        IQueryable<T> messages,
        AppLock outboxLock,
        IClock clock,
        int batchSize,
        CancellationToken ct)
        where T : OutboxMessage
    {
        await using var transaction = await db.Database.BeginLockedAsync(outboxLock, ct);
        var now = clock.UtcNow;
        var due = await messages
            .Due(now)
            .OrderBy(m => m.CreatedAt)
            .Take(batchSize)
            .ToListAsync(ct);
        due.ForEach(message => message.Claim(now));

        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return due;
    }
}
