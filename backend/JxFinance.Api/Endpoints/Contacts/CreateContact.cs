using JxFinance.Endpoints.Contacts.Interfaces;
using JxFinance.Endpoints.Contacts.Shared;

namespace JxFinance.Endpoints.Contacts.CreateContact;

public sealed record CreateContactRequest(string Name);

public sealed class CreateContactValidator : Validator<CreateContactRequest>
{
    public CreateContactValidator()
    {
        RuleFor(r => r.Name).IsContactName();
    }
}

public sealed class CreateContactSummary : Summary<CreateContactEndpoint, CreateContactRequest>
{
    public CreateContactSummary()
    {
        Summary = "Add a person";
        Description = "Adds a person outside the household, such as a friend you lend money to or share a dinner with. "
            + "The person has no login and is visible only to you. Two people may have the same name.";
        ExampleRequest = new CreateContactRequest("Jonas");
        RequestParam(r => r.Name, "The name, 1 to 100 characters.");
        Responses[201] = "The new person, with no balance.";
        Responses[400] = "Validation failed.";
    }
}

public sealed class CreateContactEndpoint(IContactService contactService) : Endpoint<CreateContactRequest, ContactResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Contacts);
        Group<ContactsGroup>();
        Description(d => d.ProducesCreated<ContactResponse>());
    }

    public override async Task HandleAsync(CreateContactRequest req, CancellationToken ct) =>
        await Send.CreatedOrProblemAsync(await contactService.CreateAsync(req, ct), contact => contact.Id, ct);
}
