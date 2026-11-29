using JxFinance.Endpoints.Contacts.Interfaces;
using JxFinance.Endpoints.Contacts.Shared;

namespace JxFinance.Endpoints.Contacts.UpdateContact;

public sealed record UpdateContactRequest(Guid Id, string Name);

public sealed class UpdateContactValidator : Validator<UpdateContactRequest>
{
    public UpdateContactValidator()
    {
        RuleFor(r => r.Name).IsContactName();
    }
}

public sealed class UpdateContactSummary : Summary<UpdateContactEndpoint, UpdateContactRequest>
{
    public UpdateContactSummary()
    {
        Summary = "Rename a person";
        Description = "Changes the name of one of your people. Their splits, payments and balances stay.";
        ExampleRequest = new UpdateContactRequest(Guid.Empty, "Jonas K.");
        Params["id"] = ContactSummaryText.Id;
        RequestParam(r => r.Name, "The new name, 1 to 100 characters.");
        Responses[200] = "The person with their balances.";
        Responses[400] = "Validation failed.";
        Responses[404] = ContactSummaryText.NotFound;
    }
}

public sealed class UpdateContactEndpoint(IContactService contactService) : Endpoint<UpdateContactRequest, ContactResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Contacts + "/{id}");
        Group<ContactsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateContactRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await contactService.RenameAsync(req, ct), ct);
}
