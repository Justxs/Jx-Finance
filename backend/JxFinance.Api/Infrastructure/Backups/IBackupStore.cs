namespace JxFinance.Infrastructure.Backups;

public interface IBackupStore
{
    Task<IReadOnlyList<StoredBackup>> ListAsync(CancellationToken cancellationToken);

    Task<StoredBackup?> FindAsync(Guid id, CancellationToken cancellationToken);

    Task<StoredBackup> AddAsync(Guid id, Func<Stream, Task<StoredBackup>> write, CancellationToken cancellationToken);

    Task SaveAsync(StoredBackup backup, CancellationToken cancellationToken);

    Stream OpenRead(Guid id);

    void Delete(Guid id);
}
