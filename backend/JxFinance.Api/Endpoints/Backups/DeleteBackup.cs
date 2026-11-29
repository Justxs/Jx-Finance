using JxFinance.Endpoints.Backups.Interfaces;

namespace JxFinance.Endpoints.Backups.DeleteBackup;

public sealed class DeleteBackupSummary : Summary<DeleteBackupEndpoint>
{
    public DeleteBackupSummary()
    {
        Summary = "Delete a backup";
        Description = "Administrators only. Removes the backup file from the server for good. "
            + "The data of the installation is not touched.";
        Responses[204] = "The backup is gone.";
        Responses[403] = "Only administrators can delete a backup.";
        Responses[404] = "No backup with this id.";
    }
}

public sealed class DeleteBackupEndpoint(IBackupService backupService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Delete(ApiRoutes.Backups + "/{id}");
        Group<BackupsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await backupService.DeleteAsync(Route<Guid>("id"), ct), ct);
}
