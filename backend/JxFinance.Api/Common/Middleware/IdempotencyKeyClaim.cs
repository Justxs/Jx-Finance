using JxFinance.Infrastructure.Auth;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Common.Middleware;

public sealed class IdempotencyKeyClaim(AppDbContext db, Guid tokenId, string key)
{
    public static readonly DomainError KeyTooLong = new(
        ErrorCodes.TextTooLong,
        $"An idempotency key holds at most {ApiIdempotencyKey.KeyMaxLength} characters.");

    public static readonly DomainError KeyMalformed = new(
        ErrorCodes.TextInvalidFormat,
        $"An idempotency key must be 1 to {ApiIdempotencyKey.KeyMaxLength} visible ASCII characters.");

    public static readonly DomainError KeyReused = new(
        ErrorCodes.IdempotencyKeyReused,
        "This idempotency key was already used for a different request. Send a new key for a new request.");

    public static readonly DomainError StillRunning = new(
        ErrorCodes.ConflictBusy,
        "The first request with this idempotency key is still running. Try again in a moment.");

    private IQueryable<ApiIdempotencyKey> Row => db.ApiIdempotencyKeys.Where(k => k.TokenId == tokenId && k.Key == key);

    public static DomainError? KeyError(string key)
    {
        if (key.Length > ApiIdempotencyKey.KeyMaxLength)
        {
            return KeyTooLong;
        }

        return key.Length == 0 || key.Any(c => c is < '!' or > '~') ? KeyMalformed : null;
    }

    public async Task<IdempotencyClaimOutcome> TakeAsync(string hash, DateTimeOffset instant, CancellationToken ct)
    {
        var now = instant.AddTicks(-(instant.Ticks % TimeSpan.TicksPerMicrosecond));
        var inserted = await db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO "ApiIdempotencyKeys" ("TokenId", "Key", "RequestHash", "CreatedAt")
            VALUES ({tokenId}, {key}, {hash}, {now})
            ON CONFLICT DO NOTHING
            """,
            ct);
        if (inserted == 1)
        {
            return new IdempotencyClaimOutcome(now);
        }

        var existing = await Row.AsNoTracking().FirstOrDefaultAsync(ct);
        if (existing is null)
        {
            return new IdempotencyClaimOutcome(now, Refusal: StillRunning);
        }

        var expired = existing.CreatedAt <= now - ApiIdempotencyKey.Lifetime;
        if (!expired && existing.RequestHash != hash)
        {
            return new IdempotencyClaimOutcome(now, Refusal: KeyReused);
        }

        if (!expired && existing.StatusCode is not null)
        {
            return new IdempotencyClaimOutcome(now, Stored: existing);
        }

        if (!expired && existing.CreatedAt > now - ApiIdempotencyKey.ClaimTimeout)
        {
            return new IdempotencyClaimOutcome(now, Refusal: StillRunning);
        }

        var taken = await Row
            .Where(k => k.CreatedAt == existing.CreatedAt)
            .ExecuteUpdateAsync(
                s => s.SetProperty(k => k.RequestHash, hash)
                    .SetProperty(k => k.CreatedAt, now)
                    .SetProperty(k => k.StatusCode, (int?)null)
                    .SetProperty(k => k.Body, (string?)null)
                    .SetProperty(k => k.Location, (string?)null),
                ct);
        return taken == 1 ? new IdempotencyClaimOutcome(now) : new IdempotencyClaimOutcome(now, Refusal: StillRunning);
    }

    public Task<int> StoreAsync(DateTimeOffset claimedAt, int statusCode, string? body, string? location) =>
        Row.Where(k => k.CreatedAt == claimedAt)
            .ExecuteUpdateAsync(
                s => s.SetProperty(k => k.StatusCode, statusCode)
                    .SetProperty(k => k.Body, body)
                    .SetProperty(k => k.Location, location),
                CancellationToken.None);

    public Task<int> ReleaseAsync(DateTimeOffset claimedAt) =>
        Row.Where(k => k.CreatedAt == claimedAt && k.StatusCode == null).ExecuteDeleteAsync(CancellationToken.None);
}

public sealed record IdempotencyClaimOutcome(DateTimeOffset ClaimedAt, ApiIdempotencyKey? Stored = null, DomainError? Refusal = null);
