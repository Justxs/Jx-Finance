using JxFinance.Common.Json;
using JxFinance.Common.OpenApi;
using JxFinance.Domain.Transactions;
using JxFinance.Endpoints.Transactions.Interfaces;
using JxFinance.Endpoints.Transactions.Shared;

namespace JxFinance.Endpoints.Transactions.UpdateTransaction;

public sealed record UpdateTransactionRequest(
    Guid Id,
    Guid AccountId,
    Guid? CategoryId,
    FlowType Type,
    [property: Money] decimal Amount,
    DateOnly Date,
    string? Description,
    IReadOnlyList<TransactionLineRequest>? Lines,
    uint Version,
    IReadOnlyList<Guid>? TagIds = null,
    Currency? Currency = null,
    Guid? RefundOfTransactionId = null,
    string? Note = null,
    int? SpreadMonths = null,
    string? Place = null,
    decimal? Latitude = null,
    decimal? Longitude = null,
    SpreadDirection? SpreadDirection = null) : ITransactionInput;

public sealed class UpdateTransactionValidator : TransactionInputValidator<UpdateTransactionRequest>
{
    public UpdateTransactionValidator()
    {
        RuleFor(r => r.Version).IsReadVersion();
    }
}

public sealed class UpdateTransactionSummary : Summary<UpdateTransactionEndpoint, UpdateTransactionRequest>
{
    public UpdateTransactionSummary()
    {
        Summary = "Update a transaction";
        Description = "Replaces the transaction. Split lines are replaced wholesale rather than merged: "
            + "send the full set you want to keep, or omit lines to turn a split back into a plain "
            + "transaction. Tags are replaced the same way: send the full set, and an empty list or an "
            + "absent tagIds clears them. The note, spreadMonths and spreadDirection are replaced too, so leaving one out clears it. "
            + "So are place, latitude and longitude while the locations feature is on; while it is off they are ignored and the stored values kept. "
            + "Moving it to another account checks linked fees, split payers, shared debt payments and import references as a bulk move does. "
            + "A refund is an expense with a negative amount: it lowers that category's spending and raises the "
            + "balance. It takes an expense category, cannot be split, and may name the purchase it refunds in "
            + "refundOfTransactionId, which must be an expense you can see and not itself a refund.";
        ExampleRequest = new UpdateTransactionRequest(
            Guid.Empty,
            Guid.Empty,
            Guid.Empty,
            FlowType.Expense,
            42.50m,
            new DateOnly(2026, 9, 12),
            "Weekly shop",
            null,
            2041u);
        RequestParam(r => r.SpreadMonths, "Optional, from 2 to 36: count the amount in equal monthly slices over this many months, starting with the month of the date, or ending with it when spreadDirection is backward. A split spreads each line's share, and a refund spreads negative slices.");
        RequestParam(r => r.SpreadDirection, "Optional, with spreadMonths: forward (the default) counts from the month of the date on, backward counts the months up to and including it, for a bill paid in arrears.");
        RequestParam(r => r.Place, "Optional place of your own, such as a shop and its address, at most 120 characters. Stored only while the locations feature is on.");
        RequestParam(r => r.Latitude, "Optional latitude from -90 to 90, sent together with longitude and kept to five decimals. Stored only while the locations feature is on.");
        RequestParam(r => r.Longitude, "Optional longitude from -180 to 180, sent together with latitude and kept to five decimals.");
        RequestParam(r => r.Version, SummaryText.ReadVersion);
        Params["id"] = "The transaction id. Takes precedence over the id in the body.";
        Responses[200] = "The updated transaction.";
        Responses[400] = "Validation failed, the split lines do not add up, a refund has lines (transaction.splitNotAllowed) or names an original that is not a visible purchase "
            + "(transaction.refundOriginalInvalid), "
            + "coordinates are out of range or come without their pair (transaction.locationInvalid), or the account, category or a tag is not visible to you.";
        Responses[404] = "No such transaction is visible to the signed-in user.";
        Responses[409] = SummaryText.StaleVersion;
    }
}

public sealed class UpdateTransactionEndpoint(ITransactionWriteService transactionService)
    : Endpoint<UpdateTransactionRequest, TransactionResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Transactions + "/{id}");
        Group<TransactionsGroup>();
        Metadata(TokenWritable.Yes);
        Description(d => d.ProducesProblemDetails(404).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(UpdateTransactionRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await transactionService.UpdateAsync(req, ct), ct);
}
