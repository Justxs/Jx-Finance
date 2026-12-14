using System.Text.Json.Serialization;
using JxFinance.Common.Json;
using JxFinance.Common.OpenApi;
using JxFinance.Domain.Contacts;
using JxFinance.Endpoints.Contacts.Interfaces;
using JxFinance.Endpoints.Contacts.Shared;

namespace JxFinance.Endpoints.Contacts.CreateContactPayment;

public sealed record CreateContactPaymentRequest(
    Guid Id,
    [property: JsonRequired] ContactPaymentDirection Direction,
    [property: Money] decimal Amount,
    Currency Currency,
    DateOnly Date,
    string? Note = null);

public sealed class CreateContactPaymentValidator : Validator<CreateContactPaymentRequest>
{
    public CreateContactPaymentValidator()
    {
        RuleFor(r => r.Direction).IsKnownEnum();
        RuleFor(r => r.Amount).IsPositiveMoney();
        RuleFor(r => r.Currency).IsKnownEnum();
        RuleFor(r => r.Date).IsRequired();
        RuleFor(r => r.Note).HasMaxLength(ContactPayment.NoteMaxLength);
    }
}

public sealed class CreateContactPaymentSummary : Summary<CreateContactPaymentEndpoint, CreateContactPaymentRequest>
{
    public CreateContactPaymentSummary()
    {
        Summary = "Record money between you and a person";
        Description = "Records that you paid the person (ToContact), for example a loan or paying back what you owed, or "
            + "that they paid you or paid for you (FromContact). Your paying raises what they owe you; their paying "
            + "lowers it. Only the payment is stored: no account changes, and money that left or reached your bank "
            + "stays the ordinary ledger row it is.";
        ExampleRequest = new CreateContactPaymentRequest(
            Guid.Empty,
            ContactPaymentDirection.ToContact,
            50.00m,
            Currency.Eur,
            new DateOnly(2026, 10, 1),
            "Loan until payday");
        Params["id"] = ContactSummaryText.Id;
        RequestParam(r => r.Direction, "ToContact when you paid them, FromContact when they paid you or for you.");
        RequestParam(r => r.Amount, SummaryText.PositiveMoney);
        Responses[201] = "The payment as a history entry.";
        Responses[400] = "Validation failed.";
        Responses[404] = ContactSummaryText.NotFound;
    }
}

public sealed class CreateContactPaymentEndpoint(IContactPaymentService paymentService)
    : Endpoint<CreateContactPaymentRequest, ContactEntryResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Contacts + "/{id}/payments");
        Group<ContactsGroup>();
        Description(d => d.ProducesCreated<ContactEntryResponse>().ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CreateContactPaymentRequest req, CancellationToken ct) =>
        await Send.CreatedOrProblemAsync(
            await paymentService.CreatePaymentAsync(req, ct),
            payment => $"{ApiRoutes.ContactsPath}/payments/{payment.Id}",
            ct);
}
