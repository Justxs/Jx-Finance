using JxFinance.Endpoints.Transactions.Interfaces;
using JxFinance.Endpoints.Transactions.Shared;

namespace JxFinance.Endpoints.Transactions.GetTransactionsSummary;

public sealed class GetTransactionsSummaryRequest : TransactionFilterRequest;

public sealed class GetTransactionsSummaryValidator : TransactionFilterValidator<GetTransactionsSummaryRequest>;

public sealed class GetTransactionsSummarySummary : Summary<GetTransactionsSummaryEndpoint, GetTransactionsSummaryRequest>
{
    public GetTransactionsSummarySummary()
    {
        Summary = "Total the filtered transactions";
        Description = "Returns the row count and the income and expense totals of every transaction the "
            + "list endpoint would return for the same filters, across all pages. Transfers are not "
            + "transactions and are never counted. A refund is an expense with a negative amount, so the expense total is net of refunds.";
        this.DescribeTransactionFilter();
        Responses[200] = "The count and totals of the matching transactions.";
    }
}

public sealed class GetTransactionsSummaryEndpoint(ITransactionQueryService transactionService)
    : Endpoint<GetTransactionsSummaryRequest, TransactionsSummaryResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Transactions + "/summary");
        Group<TransactionsGroup>();
    }

    public override async Task HandleAsync(GetTransactionsSummaryRequest req, CancellationToken ct) =>
        await Send.OkAsync(await transactionService.GetSummaryAsync(req, ct), ct);
}
