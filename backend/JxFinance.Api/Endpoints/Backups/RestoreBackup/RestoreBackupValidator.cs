namespace JxFinance.Endpoints.Backups.RestoreBackup;

public sealed class RestoreBackupValidator : Validator<RestoreBackupRequest>
{
    public RestoreBackupValidator()
    {
        RuleFor(r => r.Password).IsRequired().HasMaxLength(100);
    }
}
