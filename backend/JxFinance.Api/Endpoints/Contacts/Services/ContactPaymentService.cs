using JxFinance.Common.SettleUp;
using JxFinance.Common.Trash;
using JxFinance.Domain.Contacts;
using JxFinance.Domain.Trash;
using JxFinance.Endpoints.Contacts.CreateContactPayment;
using JxFinance.Endpoints.Contacts.GetContactEntries;
using JxFinance.Endpoints.Contacts.Interfaces;
using JxFinance.Endpoints.Contacts.Shared;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Contacts.Services;

[RegisterService<IContactPaymentService>(LifeTime.Scoped)]
public sealed class ContactPaymentService(AppDbContext db, IDeletionRecorder deletions) : IContactPaymentService
{
    private static readonly DomainError ContactMissing = EntityLookup.NotFound("Person not found.");
    private static readonly DomainError PaymentMissing = EntityLookup.NotFound("Payment not found.");

    public async Task<Result<PagedResponse<ContactEntryResponse>>> GetEntriesAsync(
        GetContactEntriesRequest request,
        CancellationToken cancellationToken)
    {
        var contactId = new ContactId(request.Id);
        if (!await db.Contacts.AnyAsync(c => c.Id == contactId, cancellationToken))
        {
            return ContactMissing;
        }

        var shares = await db.ContactSplitShares
            .Where(s => s.ContactId == contactId)
            .Join(db.ContactSplits, s => s.ContactSplitId, split => split.Id, (s, split) => new
            {
                split.Id,
                split.TransactionId,
                split.Date,
                split.Description,
                split.Amount.Currency,
                s.Amount,
                split.CreatedAt,
            })
            .ToListAsync(cancellationToken);
        var counted = await SplitRules.CountedAsync(db, shares.Select(s => s.TransactionId), cancellationToken);
        var payments = await db.ContactPayments
            .AsNoTracking()
            .Where(p => p.ContactId == contactId)
            .ToListAsync(cancellationToken);

        var entries = shares
            .Select(s => (s.CreatedAt, Entry: new ContactEntryResponse(
                s.Id.Value,
                ContactEntryKind.Split,
                s.Date,
                s.Description,
                s.Amount,
                s.Currency,
                null,
                counted.Contains(s.TransactionId))))
            .Concat(payments.Select(p => (p.CreatedAt, Entry: ToEntry(p))))
            .OrderByDescending(e => e.Entry.Date)
            .ThenByDescending(e => e.CreatedAt)
            .ThenBy(e => e.Entry.Id)
            .Select(e => e.Entry)
            .ToList();
        var page = Math.Max(request.Page, 1);
        var pageSize = Math.Clamp(request.PageSize, 1, Paging.MaxPageSize);

        return new PagedResponse<ContactEntryResponse>(
            [.. entries.Skip((page - 1) * pageSize).Take(pageSize)],
            page,
            pageSize,
            entries.Count);
    }

    public async Task<Result<ContactEntryResponse>> CreatePaymentAsync(
        CreateContactPaymentRequest request,
        CancellationToken cancellationToken)
    {
        var contactId = new ContactId(request.Id);
        if (!await db.Contacts.AnyAsync(c => c.Id == contactId, cancellationToken))
        {
            return ContactMissing;
        }

        var payment = new ContactPayment
        {
            ContactId = contactId,
            Direction = request.Direction,
            Amount = new Money(request.Amount, request.Currency),
            Date = request.Date,
            Note = OptionalText.Normalize(request.Note),
        };
        db.ContactPayments.Add(payment);
        await db.SaveChangesAsync(cancellationToken);

        return ToEntry(payment);
    }

    public async Task<Result<Guid>> DeletePaymentAsync(Guid id, CancellationToken cancellationToken)
    {
        var paymentId = new ContactPaymentId(id);
        if (await db.ContactPayments.FirstOrDefaultAsync(p => p.Id == paymentId, cancellationToken) is not { } payment)
        {
            return PaymentMissing;
        }

        var name = await db.Contacts.Where(c => c.Id == payment.ContactId).Select(c => c.Name).FirstOrDefaultAsync(cancellationToken) ?? "";
        deletions.Record(
            TrashKind.ContactPayment,
            id,
            payment.Direction == ContactPaymentDirection.ToContact
                ? SettleUpText.Paid("You", name, payment.Amount)
                : SettleUpText.Paid(name, "you", payment.Amount));
        db.ContactPayments.Remove(payment);
        await db.SaveChangesAsync(cancellationToken);

        return id;
    }

    private static ContactEntryResponse ToEntry(ContactPayment payment) => new(
        payment.Id.Value,
        ContactEntryKind.Payment,
        payment.Date,
        payment.Note,
        payment.Amount.Amount,
        payment.Amount.Currency,
        payment.Direction,
        true);
}
