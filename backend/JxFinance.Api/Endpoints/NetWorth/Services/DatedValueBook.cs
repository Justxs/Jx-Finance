using System.Linq.Expressions;
using JxFinance.Domain.NetWorth;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.NetWorth.Services;

public sealed class DatedValueBook<TOwner, TPoint>(
    Func<AppDbContext, DbSet<TPoint>> points,
    Func<TOwner, object> ownerKey,
    Func<TOwner, Expression<Func<TPoint, bool>>> belongsTo,
    Func<TOwner, DateOnly, TPoint> create,
    DomainError lastPoint,
    DomainError busy,
    DomainError missing)
    where TOwner : IDatedValueOwner
    where TPoint : class, IDatedValue
{
    public async Task<TPoint> RecordAsync(
        AppDbContext db,
        TOwner owner,
        DateOnly date,
        decimal value,
        CancellationToken cancellationToken)
    {
        var point = await points(db).FindAsync([ownerKey(owner), date], cancellationToken);
        if (point is null)
        {
            point = create(owner, date);
            points(db).Add(point);
        }

        point.Value = value;
        if (date >= owner.AsOf)
        {
            owner.Value = new Money(value, owner.Value.Currency);
            owner.AsOf = date;
        }

        return point;
    }

    public async Task<IReadOnlyList<TPoint>> ListAsync(AppDbContext db, TOwner owner, CancellationToken cancellationToken) =>
        await points(db)
            .AsNoTracking()
            .Where(belongsTo(owner))
            .OrderByDescending(p => p.Date)
            .ToListAsync(cancellationToken);

    public async Task<DomainError?> SetAsync(
        AppDbContext db,
        TOwner owner,
        DateOnly date,
        decimal value,
        string? note,
        CancellationToken cancellationToken)
    {
        var point = await RecordAsync(db, owner, date, value, cancellationToken);
        point.Note = OptionalText.Normalize(note);
        return await db.SaveOrConflictAsync(busy, cancellationToken);
    }

    public async Task<Result> DeleteAsync(
        AppDbContext db,
        Guid ownerId,
        DateOnly date,
        Func<Task<Result<TOwner>>> findOwner,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.LockAsync(ownerId, cancellationToken);
        var found = await findOwner();
        if (!found.TryGetValue(out var owner))
        {
            return found.Error;
        }

        if (await points(db).Where(belongsTo(owner)).FirstOrDefaultAsync(p => p.Date == date, cancellationToken) is not { } point)
        {
            return missing;
        }

        var newest = await points(db)
            .AsNoTracking()
            .Where(belongsTo(owner))
            .Where(p => p.Date != date)
            .OrderByDescending(p => p.Date)
            .FirstOrDefaultAsync(cancellationToken);
        if (newest is null)
        {
            return lastPoint;
        }

        points(db).Remove(point);
        owner.Value = new Money(newest.Value, owner.Value.Currency);
        owner.AsOf = newest.Date;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return Result.Success();
    }
}
