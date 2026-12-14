using System.Data;
using System.IO.Compression;
using System.Net.Mime;
using System.Text.Json;
using JxFinance.Endpoints.Backups.Interfaces;
using JxFinance.Endpoints.Backups.Shared;
using JxFinance.Infrastructure.Attachments;
using JxFinance.Infrastructure.Backups;
using JxFinance.Infrastructure.Configuration;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;

namespace JxFinance.Endpoints.Backups.Services;

[RegisterService<IBackupService>(LifeTime.Scoped)]
public sealed class BackupService(
    AppDbContext db,
    IBackupStore backups,
    IAttachmentStore files,
    IClock clock,
    IOptions<AppOptions> options,
    ILogger<BackupService> logger) : IBackupService
{
    private static readonly DomainError NotFound = EntityLookup.NotFound("The backup does not exist.");

    public async Task<IReadOnlyList<BackupResponse>> GetAllAsync(CancellationToken cancellationToken)
    {
        var migration = BackupDatabase.CurrentMigration(db);
        return [.. (await backups.ListAsync(cancellationToken)).Select(b => ToResponse(b, migration))];
    }

    public async Task<BackupResponse> CreateAsync(string? note, CancellationToken cancellationToken)
    {
        var id = Guid.NewGuid();
        var migration = BackupDatabase.CurrentMigration(db);
        var createdAt = clock.UtcNow;

        var stored = await backups.AddAsync(
            id,
            async stream =>
            {
                var (tables, rows, attachments) = await WriteArchiveAsync(stream, createdAt, migration, cancellationToken);
                return new StoredBackup(id, createdAt, OptionalText.Normalize(note), migration, tables, rows, Uploaded: false)
                {
                    Attachments = attachments,
                };
            },
            cancellationToken);

        logger.BackupCreated(id, stored.Rows, stored.Attachments, stored.SizeBytes);
        return ToResponse(stored, migration);
    }

    public async Task<Result<BackupResponse>> UploadAsync(Stream input, string? note, CancellationToken cancellationToken)
    {
        var container = await BackupArchive.DetectAsync(input, cancellationToken);
        var inspector = new BackupInspector();
        var attachments = 0;
        var failure = await BackupDocuments.ReadAsync(
            input,
            options.Value.BackupMaxDecompressedBytes,
            container,
            inspector,
            archive =>
            {
                attachments = archive is null ? 0 : BackupArchive.CountAttachments(archive);
                return Task.CompletedTask;
            },
            cancellationToken);
        if (failure is not null)
        {
            return failure;
        }

        var id = Guid.NewGuid();
        var stored = await backups.AddAsync(
            id,
            async stream =>
            {
                input.Position = 0;
                if (container == BackupContainer.Json)
                {
                    await using var gzip = new GZipStream(stream, CompressionLevel.Optimal, leaveOpen: true);
                    await input.CopyToAsync(gzip, cancellationToken);
                }
                else
                {
                    await input.CopyToAsync(stream, cancellationToken);
                }

                return new StoredBackup(
                    id,
                    inspector.Header!.CreatedAt,
                    OptionalText.Normalize(note),
                    inspector.Header.Migration ?? "",
                    inspector.Tables,
                    inspector.Rows,
                    Uploaded: true)
                {
                    Attachments = attachments,
                };
            },
            cancellationToken);

        return ToResponse(stored, BackupDatabase.CurrentMigration(db));
    }

    public async Task<Result<BackupResponse>> UpdateAsync(Guid id, string? note, CancellationToken cancellationToken)
    {
        if (await backups.FindAsync(id, cancellationToken) is not { } stored)
        {
            return NotFound;
        }

        var updated = stored with { Note = OptionalText.Normalize(note) };
        await backups.SaveAsync(updated, cancellationToken);
        return ToResponse(updated, BackupDatabase.CurrentMigration(db));
    }

    public async Task<Result> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        if (await backups.FindAsync(id, cancellationToken) is null)
        {
            return NotFound;
        }

        backups.Delete(id);
        logger.BackupDeleted(id);
        return Result.Success();
    }

    public async Task<Result<BackupDownload>> OpenAsync(Guid id, CancellationToken cancellationToken)
    {
        if (await backups.FindAsync(id, cancellationToken) is not { } stored)
        {
            return NotFound;
        }

        var (extension, contentType) = stored.IsArchive ? (".zip", MediaTypeNames.Application.Zip) : (".json.gz", MediaTypeNames.Application.GZip);
        return new BackupDownload(
            backups.OpenRead(id),
            $"jx-finance-backup-{stored.CreatedAt.UtcDateTime:yyyyMMdd-HHmmss}{extension}",
            contentType,
            stored.SizeBytes);
    }

    private static BackupResponse ToResponse(StoredBackup backup, string migration) => new(
        backup.Id,
        backup.CreatedAt,
        backup.Note,
        backup.SizeBytes,
        backup.Tables,
        backup.Rows,
        backup.Attachments,
        backup.Uploaded,
        string.Equals(backup.Migration, migration, StringComparison.Ordinal));

    private async Task<(int Tables, long Rows, int Attachments)> WriteArchiveAsync(
        Stream output,
        DateTimeOffset createdAt,
        string migration,
        CancellationToken cancellationToken)
    {
        await using var archive = await ZipArchive.CreateAsync(output, ZipArchiveMode.Create, leaveOpen: true, entryNameEncoding: null, cancellationToken);
        (int Tables, long Rows, List<Guid> Attachments) written;
        await using (var document = await archive.CreateEntry(BackupArchive.DocumentEntry, CompressionLevel.Optimal).OpenAsync(cancellationToken))
        {
            written = await WriteAsync(document, createdAt, migration, cancellationToken);
        }

        var attached = 0;
        foreach (var attachmentId in written.Attachments)
        {
            await using var source = files.TryOpenRead(attachmentId);
            if (source is null)
            {
                logger.BackupAttachmentFileMissing(attachmentId);
                continue;
            }

            await using var target = await archive.CreateEntry(BackupArchive.AttachmentEntry(attachmentId), CompressionLevel.NoCompression).OpenAsync(cancellationToken);
            await source.CopyToAsync(target, cancellationToken);
            attached++;
        }

        return (written.Tables, written.Rows, attached);
    }

    private async Task<(int Tables, long Rows, List<Guid> Attachments)> WriteAsync(
        Stream output,
        DateTimeOffset createdAt,
        string migration,
        CancellationToken cancellationToken)
    {
        long rows = 0;
        var tables = BackupDatabase.ReadShapes(db).Where(t => t.Exported).ToList();

        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, cancellationToken);
        var connection = (NpgsqlConnection)db.Database.GetDbConnection();

        await using var json = new Utf8JsonWriter(output);

        json.WriteStartObject();
        json.WriteString(BackupJsonNames.Format, BackupFormat.Name);
        json.WriteNumber(BackupJsonNames.Version, BackupFormat.Version);
        json.WriteString(BackupJsonNames.CreatedAt, createdAt);
        json.WriteString(BackupJsonNames.Migration, migration);
        json.WriteStartArray(BackupJsonNames.Tables);

        foreach (var table in tables)
        {
            rows += await BackupDatabase.WriteTableAsync(connection, table, json, null, [], cancellationToken);
        }

        json.WriteEndArray();
        json.WriteEndObject();
        await json.FlushAsync(cancellationToken);

        var attachments = await db.TransactionAttachments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Select(a => a.Id)
            .ToListAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return (tables.Count, rows, attachments.Select(a => a.Value).ToList());
    }
}
