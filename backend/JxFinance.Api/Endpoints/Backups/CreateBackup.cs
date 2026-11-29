using JxFinance.Endpoints.Backups.Interfaces;
using JxFinance.Endpoints.Backups.Shared;

namespace JxFinance.Endpoints.Backups.CreateBackup;

public sealed record CreateBackupRequest(string? Note) : IBackupInput;

public sealed class CreateBackupValidator : BackupInputValidator<CreateBackupRequest>;

public sealed class CreateBackupSummary : Summary<CreateBackupEndpoint, CreateBackupRequest>
{
    public CreateBackupSummary()
    {
        Summary = "Take a backup of the whole installation";
        Description = "Administrators only. Writes every table of the installation as JSON, together with every "
            + "file attached to a transaction, into one zip archive in the backup directory of the server: users with their password hashes, households, "
            + "settings, exchange rates and all financial data of every user. Sign-in sessions are left out. "
            + "Attached files, those in the trash included, are stored uncompressed next to the JSON, "
            + "so the archive is about as large as the attachment directory plus the compressed data. "
            + "The file is read from one database snapshot, so it is consistent even while others keep working. "
            + "Broker tokens inside it stay encrypted with the key directory of this installation and have to "
            + "be entered again on any other one.";
        RequestParam(r => r.Note, "Optional reminder of why the backup was taken, at most 200 characters.");
        Responses[201] = "The stored backup.";
        Responses[403] = "Only administrators can take a backup.";
        Responses[429] = "More than 10 backups in five minutes; wait and retry.";
    }
}

public sealed class CreateBackupEndpoint(IBackupService backupService) : Endpoint<CreateBackupRequest, BackupResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Backups);
        Group<BackupsGroup>();
        Throttle(hitLimit: 10, durationSeconds: 300);
        Description(d => d.ProducesCreated<BackupResponse>().Produces(429));
    }

    public override async Task HandleAsync(CreateBackupRequest req, CancellationToken ct)
    {
        var backup = await backupService.CreateAsync(req.Note, ct);
        await Send.CreatedAsync($"{ApiRoutes.BackupsPath}/{backup.Id}", backup, ct);
    }
}
