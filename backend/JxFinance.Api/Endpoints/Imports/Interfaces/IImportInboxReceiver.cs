using JxFinance.Endpoints.Imports.Shared;

namespace JxFinance.Endpoints.Imports.Interfaces;

public interface IImportInboxReceiver
{
    Task<string?> ReceiveAsync(InboxDrop drop, CancellationToken cancellationToken);
}
