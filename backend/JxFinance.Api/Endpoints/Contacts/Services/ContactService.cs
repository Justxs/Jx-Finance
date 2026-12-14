using JxFinance.Common.Trash;
using JxFinance.Domain.Contacts;
using JxFinance.Domain.Trash;
using JxFinance.Endpoints.Contacts.CreateContact;
using JxFinance.Endpoints.Contacts.Interfaces;
using JxFinance.Endpoints.Contacts.Shared;
using JxFinance.Endpoints.Contacts.UpdateContact;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Contacts.Services;

[RegisterService<IContactService>(LifeTime.Scoped)]
public sealed class ContactService(AppDbContext db, IDeletionRecorder deletions, IContactBalanceService contactBalances) : IContactService
{
    private static readonly DomainError ContactMissing = EntityLookup.NotFound("Person not found.");

    public async Task<IReadOnlyList<ContactResponse>> GetAllAsync(CancellationToken cancellationToken)
    {
        var contacts = await db.Contacts.AsNoTracking().ToListAsync(cancellationToken);
        return await DescribeAsync(
            [.. contacts.OrderBy(c => c.Name, StringComparer.CurrentCultureIgnoreCase).ThenBy(c => c.Id.Value)],
            cancellationToken);
    }

    public async Task<Result<ContactResponse>> CreateAsync(CreateContactRequest request, CancellationToken cancellationToken)
    {
        var contact = new Contact { Name = request.Name.Trim() };
        db.Contacts.Add(contact);
        await db.SaveChangesAsync(cancellationToken);

        return new ContactResponse(contact.Id.Value, contact.Name, []);
    }

    public async Task<Result<ContactResponse>> RenameAsync(UpdateContactRequest request, CancellationToken cancellationToken)
    {
        var id = new ContactId(request.Id);
        var renamed = await db.UpdateOrNotFoundAsync<Contact>(
            c => c.Id == id,
            ContactMissing,
            c => c.Name = request.Name.Trim(),
            cancellationToken);
        if (!renamed.TryGetValue(out var contact))
        {
            return renamed.Error;
        }

        return (await DescribeAsync([contact], cancellationToken))[0];
    }

    public Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        var contactId = new ContactId(id);
        return db.DeleteOrNotFoundAsync<Contact>(
            id,
            c => c.Id == contactId,
            ContactMissing,
            contact => deletions.Record(TrashKind.Contact, id, contact.Name),
            cancellationToken);
    }

    private async Task<List<ContactResponse>> DescribeAsync(
        IReadOnlyList<Contact> contacts,
        CancellationToken cancellationToken)
    {
        var balances = await contactBalances.GetBalancesAsync(cancellationToken);
        return
        [
            .. contacts.Select(contact => new ContactResponse(
                contact.Id.Value,
                contact.Name,
                [
                    .. balances
                        .Where(b => b.Key.ContactId == contact.Id.Value)
                        .OrderBy(b => b.Key.Currency)
                        .Select(b => new ContactBalanceResponse(b.Key.Currency, b.Value)),
                ])),
        ];
    }
}
