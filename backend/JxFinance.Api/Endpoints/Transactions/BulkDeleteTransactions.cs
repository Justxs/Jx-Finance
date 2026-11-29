using JxFinance.Endpoints.Transactions.Interfaces;
using JxFinance.Endpoints.Transactions.Shared;

namespace JxFinance.Endpoints.Transactions.BulkDeleteTransactions;

public sealed record BulkDeleteTransactionsRequest(IReadOnlyList<Guid> TransactionIds);

public sealed record BulkDeleteTransactionsResponse(int Deleted);

public sealed class BulkDeleteTransactionsValidator : Validator<BulkDeleteTransactionsRequest>
{
    public BulkDeleteTransactionsValidator()
    {
        RuleFor(r => r.TransactionIds).IsBulkSelection("deleted");
        RuleForEach(r => r.TransactionIds).IsRequired();
    }
}

public sealed class BulkDeleteTransactionsSummary
    : Summary<BulkDeleteTransactionsEndpoint, BulkDeleteTransactionsRequest>
{
    public BulkDeleteTransactionsSummary()
    {
        Summary = "Delete several transactions";
        Description = "Deletes every listed transaction exactly as DELETE /api/transactions/{id} does, in one "
            + "save: each keeps its split lines, tags and files, and each gets its own trash entry, so "
            + "POST /api/trash/restore-transactions brings the whole selection back in one call and "
            + "POST /api/trash/restore brings back any one of them. Split rows and members of a transaction "
            + "group are accepted like any other row. The request is all-or-nothing: if any id is not visible "
            + "to you, nothing is deleted. Repeated ids count once. A read-and-write API token cannot call it.";
        ExampleRequest = new BulkDeleteTransactionsRequest([Guid.Empty]);
        RequestParam(r => r.TransactionIds, "Between 1 and 200 transaction ids.");
        Responses[200] = "The number of transactions deleted.";
        Responses[400] = "Validation failed.";
        Responses[404] = "At least one listed transaction is not visible to the signed-in user.";
    }
}

public sealed class BulkDeleteTransactionsEndpoint(ITransactionWriteService transactionService)
    : Endpoint<BulkDeleteTransactionsRequest, BulkDeleteTransactionsResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Transactions + "/bulk-delete");
        Group<TransactionsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(BulkDeleteTransactionsRequest req, CancellationToken ct)
    {
        var result = await transactionService.BulkDeleteAsync(req, ct);
        await Send.OkOrProblemAsync(result.Map(deleted => new BulkDeleteTransactionsResponse(deleted)), ct);
    }
}
