using JxFinance.Endpoints.Backups.Interfaces;
using JxFinance.Endpoints.Backups.Shared;

namespace JxFinance.Endpoints.Backups.UploadBackup;

public sealed class UploadBackupRequest : IBackupInput
{
    public IFormFile File { get; set; } = default!;

    public string? Note { get; set; }
}

public sealed class UploadBackupValidator : BackupInputValidator<UploadBackupRequest>;

public sealed class UploadBackupSummary : Summary<UploadBackupEndpoint, UploadBackupRequest>
{
    public UploadBackupSummary()
    {
        Summary = "Add a downloaded backup to the server";
        Description = "Administrators only. Stores a backup file that was downloaded earlier, from this or "
            + "another installation, so it appears in the list and can be restored. Nothing is restored by "
            + "this call. The listed date is the moment the backup was taken, not the upload. Send the file "
            + "as multipart/form-data.";
        Params["file"] = "A backup file: a zip archive as downloaded, or a gzip-compressed or plain JSON backup from before attachments existed, at most 2 GB.";
        Params["note"] = "Optional reminder, at most 200 characters.";
        Responses[201] = "The stored backup.";
        Responses[400] = "No file, a file over 2 GB, a file that is not a backup, or one that holds more data once decompressed than the installation accepts (backup.tooLarge).";
        Responses[403] = "Only administrators can upload a backup.";
        Responses[429] = "More than 10 uploads in five minutes; wait and retry.";
    }
}

public sealed class UploadBackupEndpoint(IBackupService backupService) : Endpoint<UploadBackupRequest, BackupResponse>
{
    public const long MaxFileBytes = 2L * 1024 * 1024 * 1024;

    public override void Configure()
    {
        Post(ApiRoutes.Backups + "/upload");
        Group<BackupsGroup>();
        AllowFileUploads();
        MaxRequestBodySize(MaxFileBytes + (1024 * 1024));
        Throttle(hitLimit: 10, durationSeconds: 300);
        Description(d => d.ProducesCreated<BackupResponse>().Produces(429));
    }

    public override async Task HandleAsync(UploadBackupRequest req, CancellationToken ct)
    {
        if (req.File is null || req.File.Length is <= 0 or > MaxFileBytes)
        {
            AddError(r => r.File, "Choose a non-empty backup file no larger than 2 GB.", ErrorCodes.BackupInvalidFile);
            await Send.ErrorsAsync(cancellation: ct);
            return;
        }

        await using var stream = req.File.OpenReadStream();
        await Send.CreatedOrProblemAsync(await backupService.UploadAsync(stream, req.Note, ct), backup => $"{ApiRoutes.BackupsPath}/{backup.Id}", ct);
    }
}
