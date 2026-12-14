using JxFinance.Endpoints.Contacts.CreateContactPayment;
using JxFinance.Endpoints.Contacts.GetContactEntries;
using JxFinance.Endpoints.Contacts.Shared;

namespace JxFinance.Endpoints.Contacts.Interfaces;

public interface IContactPaymentService
{
    Task<Result<PagedResponse<ContactEntryResponse>>> GetEntriesAsync(
        GetContactEntriesRequest request,
        CancellationToken cancellationToken);

    Task<Result<ContactEntryResponse>> CreatePaymentAsync(
        CreateContactPaymentRequest request,
        CancellationToken cancellationToken);

    Task<Result<Guid>> DeletePaymentAsync(Guid id, CancellationToken cancellationToken);
}
