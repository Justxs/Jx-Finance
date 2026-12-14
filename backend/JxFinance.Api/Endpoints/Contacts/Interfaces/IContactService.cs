using JxFinance.Endpoints.Contacts.CreateContact;
using JxFinance.Endpoints.Contacts.Shared;
using JxFinance.Endpoints.Contacts.UpdateContact;

namespace JxFinance.Endpoints.Contacts.Interfaces;

public interface IContactService
{
    Task<IReadOnlyList<ContactResponse>> GetAllAsync(CancellationToken cancellationToken);

    Task<Result<ContactResponse>> CreateAsync(CreateContactRequest request, CancellationToken cancellationToken);

    Task<Result<ContactResponse>> RenameAsync(UpdateContactRequest request, CancellationToken cancellationToken);

    Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken cancellationToken);
}
