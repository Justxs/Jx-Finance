using JxFinance.Endpoints.Backups.RestoreBackup;

namespace JxFinance.Endpoints.Backups.Interfaces;

public interface IBackupRestoreService
{
    Task<Result<RestoreBackupResponse>> RestoreAsync(Guid id, string password, CancellationToken cancellationToken);
}
