using System.IO.Compression;
using System.Text.Json;
using JxFinance.Endpoints.Backups.Interfaces;
using JxFinance.Endpoints.Backups.Shared;
using JxFinance.Infrastructure.Attachments;
using JxFinance.Infrastructure.Backups;

namespace JxFinance.Endpoints.Backups.Services;

internal static class BackupDocuments
{
    public static async Task<DomainError?> ReadAsync(
        Stream input,
        long maximumBytes,
        BackupContainer container,
        IBackupVisitor visitor,
        Func<ZipArchive?, Task> afterDocument,
        CancellationToken cancellationToken)
    {
        try
        {
            if (container == BackupContainer.Zip)
            {
                await using var archive = await ZipArchive.CreateAsync(input, ZipArchiveMode.Read, leaveOpen: true, entryNameEncoding: null, cancellationToken);
                await using (var document = await BackupArchive.Document(archive).OpenAsync(cancellationToken))
                {
                    await ReadDocumentAsync(document, maximumBytes, visitor, cancellationToken);
                }

                await afterDocument(archive);
            }
            else
            {
                await using var gzip = container == BackupContainer.Gzip
                    ? new GZipStream(input, CompressionMode.Decompress, leaveOpen: true)
                    : null;
                await ReadDocumentAsync(gzip ?? input, maximumBytes, visitor, cancellationToken);
                await afterDocument(null);
            }

            return null;
        }
        catch (BackupTooLargeException)
        {
            return new DomainError(
                ErrorCodes.BackupTooLarge,
                $"The backup holds more than {maximumBytes / (1024 * 1024)} MB of data once decompressed.");
        }
        catch (BackupFileException ex)
        {
            return new DomainError(ex.Code, ex.Message);
        }
        catch (AttachmentTooLargeException)
        {
            return new DomainError(ErrorCodes.BackupInvalidFile, "A file in the backup is larger than an attachment can be.");
        }
        catch (Exception ex) when (ex is JsonException or InvalidDataException)
        {
            return new DomainError(ErrorCodes.BackupInvalidFile, "The file is not a Jx Finance backup.");
        }
    }

    private static async Task ReadDocumentAsync(
        Stream document,
        long maximumBytes,
        IBackupVisitor visitor,
        CancellationToken cancellationToken)
    {
        await using var limited = new LimitedReadStream(document, maximumBytes);
        await new BackupReader(visitor).ReadAsync(limited, cancellationToken);
    }
}
