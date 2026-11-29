using JxFinance.Endpoints.Backups.Interfaces;
using JxFinance.Endpoints.Backups.Shared;

namespace JxFinance.Endpoints.Backups.UpdateBackup;

public sealed record UpdateBackupRequest(Guid Id, string? Note) : IBackupInput;

public sealed class UpdateBackupValidator : BackupInputValidator<UpdateBackupRequest>;

public sealed class UpdateBackupSummary : Summary<UpdateBackupEndpoint, UpdateBackupRequest>
{
    public UpdateBackupSummary()
    {
        Summary = "Change the note of a backup";
        Description = "Administrators only. The note is the only part of a stored backup that can change; "
            + "the file itself is never rewritten.";
        RequestParam(r => r.Note, "The new note, at most 200 characters. Null or blank removes it.");
        Responses[200] = "The backup with its new note.";
        Responses[403] = "Only administrators can change a backup.";
        Responses[404] = "No backup with this id.";
    }
}

public sealed class UpdateBackupEndpoint(IBackupService backupService) : Endpoint<UpdateBackupRequest, BackupResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Backups + "/{id}");
        Group<BackupsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateBackupRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await backupService.UpdateAsync(req.Id, req.Note, ct), ct);
}
