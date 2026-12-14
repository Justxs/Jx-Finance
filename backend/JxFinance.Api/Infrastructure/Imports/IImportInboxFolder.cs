namespace JxFinance.Infrastructure.Imports;

public interface IImportInboxFolder
{
    string? Directory { get; }

    IReadOnlyList<InboxEntry> Ready();

    void Done(InboxEntry entry);

    void Fail(InboxEntry entry, string reason);

    IReadOnlyList<InboxFailure> RecentFailures();
}
