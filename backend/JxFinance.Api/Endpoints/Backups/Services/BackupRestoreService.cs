using System.Data;
using System.IO.Compression;
using JxFinance.Common.Settings;
using JxFinance.Domain.Transactions;
using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Endpoints.Backups.Interfaces;
using JxFinance.Endpoints.Backups.RestoreBackup;
using JxFinance.Endpoints.Backups.Shared;
using JxFinance.Infrastructure.Attachments;
using JxFinance.Infrastructure.Backups;
using JxFinance.Infrastructure.Configuration;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;

namespace JxFinance.Endpoints.Backups.Services;

[RegisterService<IBackupRestoreService>(LifeTime.Scoped)]
public sealed class BackupRestoreService(
    AppDbContext db,
    IBackupStore backups,
    IAttachmentStore files,
    IInstanceSettingsStore store,
    IReauthenticator reauthenticator,
    IOptions<AppOptions> options,
    ILogger<BackupRestoreService> logger) : IBackupRestoreService
{
    private static readonly DomainError NotFound = EntityLookup.NotFound("The backup does not exist.");

    public async Task<Result<RestoreBackupResponse>> RestoreAsync(Guid id, string password, CancellationToken cancellationToken)
    {
        var reauthenticated = await reauthenticator.ReauthenticateAsync(
            password,
            new DomainError(ErrorCodes.AccessForbidden, "Only administrators can restore a backup."),
            cancellationToken);
        if (reauthenticated.IsFailure)
        {
            return reauthenticated.Error;
        }

        if (await backups.FindAsync(id, cancellationToken) is null)
        {
            return NotFound;
        }

        await using var stream = backups.OpenRead(id);
        return await RestoreAsync(stream, cancellationToken);
    }

    private async Task<Result<RestoreBackupResponse>> RestoreAsync(Stream input, CancellationToken cancellationToken)
    {
        var container = await BackupArchive.DetectAsync(input, cancellationToken);
        var migration = BackupDatabase.CurrentMigration(db);
        await using var restorer = new BackupRestorer(db, BackupDatabase.ReadShapes(db), migration, options.Value.BackupLockTimeoutSeconds);
        using var staging = files.BeginStaging();
        var missing = 0;

        try
        {
            var failure = await BackupDocuments.ReadAsync(
                input,
                options.Value.BackupMaxDecompressedBytes,
                container,
                restorer,
                async archive => missing = await StageAttachmentsAsync(archive, staging, cancellationToken),
                cancellationToken);
            if (failure is not null)
            {
                return failure;
            }

            await restorer.CompleteAsync(cancellationToken);
        }
        catch (BackupFileException ex)
        {
            return new DomainError(ex.Code, ex.Message);
        }
        catch (PostgresException ex) when (ex.SqlState.StartsWith("22", StringComparison.Ordinal)
            || ex.SqlState.StartsWith("23", StringComparison.Ordinal))
        {
            logger.RestoreRejectedData(ex);
            return new DomainError(
                ErrorCodes.BackupInvalidFile,
                "The backup holds data the database rejects. Nothing was changed.");
        }
        catch (PostgresException ex) when (ex.SqlState is PostgresErrorCodes.LockNotAvailable
            or PostgresErrorCodes.DeadlockDetected
            or PostgresErrorCodes.SerializationFailure)
        {
            logger.RestoreDatabaseBusy(ex);
            return new DomainError(
                ErrorCodes.ConflictBusy,
                "The database was busy with other work. Nothing was changed; try again in a moment.");
        }

        int attachments;
        try
        {
            attachments = staging.Publish();
        }
        catch (IOException ex)
        {
            logger.RestoreAttachmentMoveFailed(ex);
            throw;
        }

        var header = restorer.Header!;
        db.ChangeTracker.Clear();
        await StoredSettings.ReloadAsync(db, store, cancellationToken);
        logger.InstallationRestored(header.CreatedAt, restorer.Tables, restorer.Rows, attachments);
        if (missing > 0)
        {
            logger.RestoredAttachmentsMissing(missing);
        }

        return new RestoreBackupResponse(header.CreatedAt, restorer.Tables, restorer.Rows, attachments);
    }

    private async Task<int> StageAttachmentsAsync(ZipArchive? archive, AttachmentStaging staging, CancellationToken cancellationToken)
    {
        var expected = await db.TransactionAttachments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Select(a => new { a.Id, a.Sha256 })
            .ToListAsync(cancellationToken);

        var missing = 0;
        foreach (var attachment in expected)
        {
            if (archive?.GetEntry(BackupArchive.AttachmentEntry(attachment.Id.Value)) is not { } entry)
            {
                missing++;
                continue;
            }

            await using var content = await entry.OpenAsync(cancellationToken);
            var staged = await staging.AddAsync(attachment.Id.Value, content, TransactionAttachment.MaxFileBytes, cancellationToken);
            if (!string.Equals(staged.Sha256, attachment.Sha256, StringComparison.OrdinalIgnoreCase))
            {
                throw new BackupFileException("A file in the backup does not match the checksum recorded for it. Nothing was changed.");
            }
        }

        return missing;
    }
}
