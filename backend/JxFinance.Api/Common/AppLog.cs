using JxFinance.Domain.Accounts;
using JxFinance.Domain.Email;
using JxFinance.Domain.Notifications;
using JxFinance.Domain.Transactions;

namespace JxFinance.Common;

public static partial class AppLog
{
    [LoggerMessage(LogLevel.Debug, "A {Kind} email with the same deduplication key was already queued.")]
    public static partial void EmailAlreadyQueued(this ILogger logger, EmailKind kind);

    [LoggerMessage(LogLevel.Warning, "Exchange rates for {From}..{To} could not be fetched.")]
    public static partial void ExchangeRatesNotFetched(this ILogger logger, Exception exception, DateOnly from, DateOnly to);

    [LoggerMessage(LogLevel.Warning, "Instance settings could not be loaded; using defaults for this request.")]
    public static partial void InstanceSettingsNotLoaded(this ILogger logger, Exception exception);

    [LoggerMessage(LogLevel.Information, "Applying {Count} migration(s): {Migrations}")]
    public static partial void ApplyingMigrations(this ILogger logger, int count, string migrations);

    [LoggerMessage(LogLevel.Information, "Attachment {AttachmentId} added to transaction {TransactionId}: {Size} bytes of {ContentType}.")]
    public static partial void AttachmentAdded(this ILogger logger, TransactionAttachmentId attachmentId, Guid transactionId, long size, string contentType);

    [LoggerMessage(LogLevel.Warning, "Attachment {AttachmentId} has no file in the attachment directory.")]
    public static partial void AttachmentFileMissing(this ILogger logger, Guid attachmentId);

    [LoggerMessage(LogLevel.Information, "A password reset was asked for an address that cannot receive one.")]
    public static partial void PasswordResetForUnreachableAddress(this ILogger logger);

    [LoggerMessage(LogLevel.Warning, "A password reset link was not sent because App:SiteUrl is not set.")]
    public static partial void PasswordResetLinkNotSent(this ILogger logger);

    [LoggerMessage(LogLevel.Warning, "An email verification link was not sent because App:SiteUrl is not set.")]
    public static partial void VerificationLinkNotSent(this ILogger logger);

    [LoggerMessage(LogLevel.Information, "A passkey registration was refused: {Reason}")]
    public static partial void PasskeyRegistrationRefused(this ILogger logger, string? reason);

    [LoggerMessage(LogLevel.Information, "A passkey sign-in was refused: {Reason}")]
    public static partial void PasskeySignInRefused(this ILogger logger, string? reason);

    [LoggerMessage(LogLevel.Information, "Backup {BackupId} created: {Rows} rows, {Attachments} attachments, {Size} bytes.")]
    public static partial void BackupCreated(this ILogger logger, Guid backupId, long rows, int attachments, long size);

    [LoggerMessage(LogLevel.Information, "Backup {BackupId} deleted.")]
    public static partial void BackupDeleted(this ILogger logger, Guid backupId);

    [LoggerMessage(LogLevel.Warning, "Attachment {AttachmentId} has no file and is left out of the backup.")]
    public static partial void BackupAttachmentFileMissing(this ILogger logger, Guid attachmentId);

    [LoggerMessage(LogLevel.Warning, "Backup restore was rolled back because the file holds data the database rejects.")]
    public static partial void RestoreRejectedData(this ILogger logger, Exception exception);

    [LoggerMessage(LogLevel.Warning, "Backup restore was rolled back because the database was busy.")]
    public static partial void RestoreDatabaseBusy(this ILogger logger, Exception exception);

    [LoggerMessage(LogLevel.Error, "The database was restored, but moving the restored attachment files into place failed part-way.")]
    public static partial void RestoreAttachmentMoveFailed(this ILogger logger, Exception exception);

    [LoggerMessage(LogLevel.Warning, "Installation restored from a backup taken at {CreatedAt}: {Tables} tables, {Rows} rows, {Attachments} attachment files.")]
    public static partial void InstallationRestored(this ILogger logger, DateTimeOffset createdAt, int tables, long rows, int attachments);

    [LoggerMessage(LogLevel.Warning, "{Missing} attachments of the restored backup have no file in it.")]
    public static partial void RestoredAttachmentsMissing(this ILogger logger, int missing);

    [LoggerMessage(LogLevel.Warning, "Price sync for {Symbol} failed: {Error}")]
    public static partial void PriceSyncFailed(this ILogger logger, string symbol, string? error);

    [LoggerMessage(LogLevel.Information, "User {UserId} downloaded their data with {Attachments} attached files ({Missing} missing).")]
    public static partial void UserDataDownloaded(this ILogger logger, Guid userId, int attachments, int missing);

    [LoggerMessage(LogLevel.Warning, "Data import for user {UserId} was rolled back because its records already exist.")]
    public static partial void UserImportRecordsExist(this ILogger logger, Exception exception, Guid userId);

    [LoggerMessage(LogLevel.Warning, "Data import for user {UserId} was rolled back because the file holds data the database rejects.")]
    public static partial void UserImportRejectedData(this ILogger logger, Exception exception, Guid userId);

    [LoggerMessage(LogLevel.Warning, "Data import for user {UserId} was rolled back because the database was busy.")]
    public static partial void UserImportDatabaseBusy(this ILogger logger, Exception exception, Guid userId);

    [LoggerMessage(LogLevel.Information, "User {UserId} imported their data: {Tables} tables, {Rows} rows, {Attachments} files, {Removed} records dropped.")]
    public static partial void UserDataImported(this ILogger logger, Guid userId, int tables, long rows, int attachments, int removed);

    [LoggerMessage(LogLevel.Warning, "Broker sync for account {AccountId} failed: {Error}")]
    public static partial void BrokerSyncFailed(this ILogger logger, AccountId accountId, string? error);

    [LoggerMessage(LogLevel.Error, "Sending the {Channel} message {MessageId} failed.")]
    public static partial void ChatMessageSendFailed(this ILogger logger, Exception exception, ChatChannel channel, Guid messageId);

    [LoggerMessage(LogLevel.Warning, "The {Channel} message {MessageId} was given up after {Attempts} attempts: {Error}")]
    public static partial void ChatMessageGivenUp(this ILogger logger, ChatChannel channel, Guid messageId, int attempts, string? error);

    [LoggerMessage(LogLevel.Error, "Sending the {Kind} email {MessageId} failed.")]
    public static partial void EmailSendFailed(this ILogger logger, Exception exception, EmailKind kind, Guid messageId);

    [LoggerMessage(LogLevel.Warning, "The {Kind} email {MessageId} was given up after {Attempts} attempts: {Error}")]
    public static partial void EmailGivenUp(this ILogger logger, EmailKind kind, Guid messageId, int attempts, string? error);

    [LoggerMessage(LogLevel.Information, "Stored {Count} exchange rates.")]
    public static partial void ExchangeRatesStored(this ILogger logger, int count);

    [LoggerMessage(LogLevel.Warning, "Import inbox file {File} was not used: {Reason}")]
    public static partial void InboxFileNotUsed(this ILogger logger, string file, string reason);

    [LoggerMessage(LogLevel.Error, "Import inbox file {File} could not be handled; it stays for the next pass.")]
    public static partial void InboxFileNotHandled(this ILogger logger, Exception exception, string file);

    [LoggerMessage(LogLevel.Error, "{Job} for user {UserId} failed.")]
    public static partial void JobFailedForUser(this ILogger logger, Exception exception, string job, Guid userId);

    [LoggerMessage(LogLevel.Error, "{Job} failed.")]
    public static partial void JobFailed(this ILogger logger, Exception exception, string job);

    [LoggerMessage(LogLevel.Information, "Stored {Count} security prices.")]
    public static partial void SecurityPricesStored(this ILogger logger, int count);

    [LoggerMessage(LogLevel.Information, "Pruned {Count} audit events older than {Days} days.")]
    public static partial void AuditEventsPruned(this ILogger logger, int count, int days);

    [LoggerMessage(LogLevel.Information, "Pruned {Count} read notifications older than {Days} days.")]
    public static partial void ReadNotificationsPruned(this ILogger logger, int count, int days);

    [LoggerMessage(LogLevel.Information, "Deleted {Count} expired or revoked sessions.")]
    public static partial void SessionsDeleted(this ILogger logger, int count);

    [LoggerMessage(LogLevel.Information, "Deleted {Count} personal API tokens that expired more than 30 days ago.")]
    public static partial void ApiTokensDeleted(this ILogger logger, int count);

    [LoggerMessage(LogLevel.Information, "Deleted {Count} API retry keys older than a day.")]
    public static partial void RetryKeysDeleted(this ILogger logger, int count);

    [LoggerMessage(LogLevel.Information, "Removed {Count} import inbox files received more than {Days} days ago.")]
    public static partial void InboxFilesRemoved(this ILogger logger, int count, int days);

    [LoggerMessage(LogLevel.Information, "Purged {Count} records deleted more than {Days} days ago.")]
    public static partial void DeletedRecordsPurged(this ILogger logger, int count, int days);

    [LoggerMessage(LogLevel.Information, "Purged {Count} attachments deleted more than {Days} days ago.")]
    public static partial void DeletedAttachmentsPurged(this ILogger logger, int count, int days);

    [LoggerMessage(LogLevel.Information, "Removed {Count} attachment files that no row refers to.")]
    public static partial void OrphanAttachmentFilesRemoved(this ILogger logger, int count);

    [LoggerMessage(LogLevel.Information, "Removed {Count} receipt readings whose file is gone or whose read failed.")]
    public static partial void ReceiptReadingsRemoved(this ILogger logger, int count);

    [LoggerMessage(LogLevel.Information, "Pruned {Count} trash entries older than {Days} days.")]
    public static partial void TrashEntriesPruned(this ILogger logger, int count, int days);

    [LoggerMessage(LogLevel.Error, "{Job} step {Step} failed; the remaining steps still run.")]
    public static partial void JobStepFailed(this ILogger logger, Exception exception, string job, string step);

    [LoggerMessage(LogLevel.Information, "Seeded the dev user {UserId}.")]
    public static partial void DevUserSeeded(this ILogger logger, Guid userId);

    [LoggerMessage(LogLevel.Information, "Seeded {Count} starter categories.")]
    public static partial void StarterCategoriesSeeded(this ILogger logger, int count);

    [LoggerMessage(LogLevel.Warning, "Sending mail through {Host}:{Port} failed.")]
    public static partial void MailSendFailed(this ILogger logger, Exception exception, string host, int port);

    [LoggerMessage(LogLevel.Warning, "Tesseract could not be started: {Error}.")]
    public static partial void TesseractNotStarted(this ILogger logger, string error);

    [LoggerMessage(LogLevel.Warning, "Tesseract exited with {ExitCode}: {Error}")]
    public static partial void TesseractExited(this ILogger logger, int exitCode, string error);

    [LoggerMessage(LogLevel.Warning, "Tesseract stopped reading the image: {Error}.")]
    public static partial void TesseractStoppedReading(this ILogger logger, string error);

    [LoggerMessage(LogLevel.Warning, "Tesseract did not finish reading a receipt within {Timeout}.")]
    public static partial void TesseractTimedOut(this ILogger logger, TimeSpan timeout);
}
