using JxFinance.Endpoints.Contacts.CreateContactSplit;
using JxFinance.Endpoints.Contacts.Shared;
using JxFinance.Endpoints.Contacts.UpdateContactSplit;

namespace JxFinance.Endpoints.Contacts.Interfaces;

public interface IContactSplitService
{
    Task<Result<ContactSplitResponse>> CreateSplitAsync(CreateContactSplitRequest request, CancellationToken cancellationToken);

    Task<Result<ContactSplitResponse>> UpdateSplitAsync(UpdateContactSplitRequest request, CancellationToken cancellationToken);

    Task<Result<Guid>> DeleteSplitAsync(Guid id, CancellationToken cancellationToken);
}
