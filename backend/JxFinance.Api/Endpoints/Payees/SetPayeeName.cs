using FluentValidation;
using JxFinance.Common.Subscriptions;
using JxFinance.Domain.Payees;
using JxFinance.Endpoints.Payees.Interfaces;
using JxFinance.Endpoints.Payees.Shared;

namespace JxFinance.Endpoints.Payees.SetPayeeName;

public sealed record SetPayeeNameRequest(string Payee, string Name);

public sealed class SetPayeeNameValidator : Validator<SetPayeeNameRequest>
{
    public SetPayeeNameValidator()
    {
        RuleFor(r => r.Payee).IsRequired().HasMaxLength(500);
        RuleFor(r => r.Payee)
            .Must(payee => SubscriptionDescription.Normalize(payee) is { Length: > 0 })
            .WithErrorCode(ErrorCodes.TextInvalidFormat)
            .WithMessage("Nothing is left of the payee after normalizing; give a description with letters in it.")
            .When(r => !string.IsNullOrWhiteSpace(r.Payee));
        RuleFor(r => r.Name).IsRequired().HasMaxLength(PayeeName.NameMaxLength);
    }
}

public sealed class SetPayeeNameSummary : Summary<SetPayeeNameEndpoint, SetPayeeNameRequest>
{
    public SetPayeeNameSummary()
    {
        Summary = "Name a payee";
        Description = "Gives a payee a display name, or renames it. The payee is normalized the way every "
            + "transaction's payee key is, so a raw bank description such as \"MAXIMA LT 1234 VILNIUS\" and a "
            + "payeeKey from the report name the same payee. The name is yours alone and changes no transaction.";
        ExampleRequest = new SetPayeeNameRequest("MAXIMA LT 1234 VILNIUS", "Maxima");
        RequestParam(r => r.Payee, "A bank description or a payee key, at most 500 characters.");
        RequestParam(r => r.Name, "The display name, at most 100 characters.");
        Responses[200] = "The payee's name as stored.";
        Responses[400] = "Validation failed, or nothing is left of the payee after normalizing (text.invalidFormat).";
        Responses[409] = "The same payee was named from another window at the same moment (conflict.busy). Try again.";
    }
}

public sealed class SetPayeeNameEndpoint(IPayeeNameService payeeNames) : Endpoint<SetPayeeNameRequest, PayeeNameResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Payees);
        Group<PayeesGroup>();
        Description(d => d.ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(SetPayeeNameRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await payeeNames.SetAsync(req, ct), ct);
}
