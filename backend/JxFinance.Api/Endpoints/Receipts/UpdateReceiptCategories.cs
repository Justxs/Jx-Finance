using FluentValidation;
using JxFinance.Domain.Receipts;
using JxFinance.Endpoints.Receipts.Interfaces;

namespace JxFinance.Endpoints.Receipts.UpdateReceiptCategories;

public sealed record UpdateReceiptCategoriesRequest(Guid Id, IReadOnlyList<ReceiptItemChoice> Items);

public sealed record ReceiptItemChoice(int Index, Guid? CategoryId);

public sealed class UpdateReceiptCategoriesValidator : Validator<UpdateReceiptCategoriesRequest>
{
    public UpdateReceiptCategoriesValidator()
    {
        RuleFor(r => r.Items).IsPresent();
        RuleForEach(r => r.Items)
            .ChildRules(item => item.RuleFor(i => i.Index).IsWithin(0, ReceiptResult.MaxItems - 1))
            .When(r => r.Items is not null);
    }
}

public sealed class UpdateReceiptCategoriesSummary : Summary<UpdateReceiptCategoriesEndpoint, UpdateReceiptCategoriesRequest>
{
    public UpdateReceiptCategoriesSummary()
    {
        Summary = "Keep the categories chosen for a receipt's items";
        Description = "Stores the category the caller chose for each listed item of one of their readings, and "
            + "remembers it for that item's name, so the next receipt with the same item gets it before any "
            + "categorization rule is tried. An item set to no category forgets its name. Names are compared after "
            + "lowercasing and dropping diacritics, digits, units and punctuation. Nothing in the ledger changes: the "
            + "split itself is saved with the transaction. Every category must be an expense category the caller can see.";
        Params["id"] = "The reading id.";
        Responses[204] = "The choices are stored.";
        Responses[400] = "An item index outside the reading (range.invalid), or a category that is not a visible "
            + "expense category (reference.notFound, category.wrongType).";
        Responses[404] = "No such reading belongs to the caller, or the feature is switched off (feature.disabled).";
    }
}

public sealed class UpdateReceiptCategoriesEndpoint(IReceiptService receiptService)
    : Endpoint<UpdateReceiptCategoriesRequest>
{
    public override void Configure()
    {
        Put(ApiRoutes.Receipts + "/{id}/categories");
        Group<ReceiptsGroup>();
        Description(d => d.Produces(204).ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateReceiptCategoriesRequest req, CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await receiptService.UpdateCategoriesAsync(req.Id, req.Items, ct), ct);
}
