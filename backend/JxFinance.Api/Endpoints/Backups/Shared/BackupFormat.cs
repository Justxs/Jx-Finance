namespace JxFinance.Endpoints.Backups.Shared;

public static class BackupFormat
{
    public const string Name = "jx-finance-backup";
    public const int Version = 1;

    public static void EnsureSupported(BackupHeader header)
    {
        if (header.Format != Name || header.Version != Version) throw new BackupFileException();
    }
}
