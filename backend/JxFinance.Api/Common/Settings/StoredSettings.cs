using JxFinance.Domain.Settings;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Common.Settings;

public static class StoredSettings
{
    public static Task<InstanceSettings?> FindAsync(AppDbContext db, CancellationToken cancellationToken) =>
        db.InstanceSettings.FirstOrDefaultAsync(s => s.Id == InstanceSettings.SingletonId, cancellationToken);

    public static async Task<InstanceSettings> ReadAsync(
        AppDbContext db,
        IInstanceSettingsStore store,
        CancellationToken cancellationToken) =>
        await db.InstanceSettings.AsNoTracking().FirstOrDefaultAsync(s => s.Id == InstanceSettings.SingletonId, cancellationToken)
            ?? store.Defaults();

    public static async Task ReloadAsync(
        AppDbContext db,
        IInstanceSettingsStore store,
        CancellationToken cancellationToken) =>
        store.Set(await ReadAsync(db, store, cancellationToken));

    public static async Task<InstanceSettings> LoadOrCreateAsync(
        AppDbContext db,
        IInstanceSettingsStore store,
        CancellationToken cancellationToken)
    {
        if (await FindAsync(db, cancellationToken) is { } stored)
        {
            return stored;
        }

        var created = store.Defaults();
        db.InstanceSettings.Add(created);
        return created;
    }

    public static async Task<DomainError?> UpdateAsync(
        AppDbContext db,
        IInstanceSettingsStore store,
        Func<InstanceSettings, Task<DomainError?>> change,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var settings = await LoadOrCreateAsync(db, store, cancellationToken);
        if (await change(settings) is { } error)
        {
            return error;
        }

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return VersionedSave.Stale;
        }

        await transaction.CommitAsync(cancellationToken);
        store.Set(settings);
        return null;
    }
}
