using JxFinance.Endpoints.Transactions.Interfaces;
using JxFinance.Endpoints.Transactions.Shared;

namespace JxFinance.Endpoints.Transactions.GetTransaction;

public sealed class GetTransactionSummary : Summary<GetTransactionEndpoint>
{
    public GetTransactionSummary()
    {
        Summary = "Get one transaction";
        Description = "Returns a single transaction, including its split lines when it has any and the "
            + "ids of the tags it carries, and for a refund the purchase it refunds (refundOf) or for a purchase the total refunded "
            + "(refundedAmount). A transaction you cannot see is reported as missing rather "
            + "than forbidden.";
        Params["id"] = "The transaction id.";
        Responses[200] = "The transaction.";
        Responses[404] = "No such transaction is visible to the signed-in user.";
    }
}

public sealed class GetTransactionEndpoint(ITransactionQueryService transactionService)
    : EndpointWithoutRequest<TransactionResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Transactions + "/{id}");
        Group<TransactionsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkOrProblemAsync(await transactionService.GetByIdAsync(Route<Guid>("id"), ct), ct);
}
