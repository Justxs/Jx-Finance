using JxFinance.Common.OpenApi;
using JxFinance.Endpoints.Transactions.Interfaces;
using JxFinance.Endpoints.Transactions.Shared;

namespace JxFinance.Endpoints.Transactions.GetTransactions;

public sealed class GetTransactionsRequest : TransactionFilterRequest, IPagedRequest
{
    public int Page { get; init; } = 1;

    public int PageSize { get; init; } = 20;

    public TransactionSortField? Sort { get; init; }

    public SortDirection? Direction { get; init; }
}

public sealed class GetTransactionsValidator : TransactionFilterValidator<GetTransactionsRequest>;

public sealed class GetTransactionsSummary : Summary<GetTransactionsEndpoint, GetTransactionsRequest>
{
    public GetTransactionsSummary()
    {
        Summary = "List transactions";
        Description = "Returns a page of the ledger, newest first, restricted to what you can see: your "
            + "own transactions plus those on the shared accounts of your households. Every filter is "
            + "optional and they combine with AND. A refund is an expense with a negative amount; it carries refundOf "
            + "(the purchase it refunds, null when that is not visible), and a purchase carries refundedAmount, the reporting-currency total of the "
            + "visible refunds that name it.";
        this.DescribePaging();
        this.DescribeTransactionFilter();
        Responses[200] = "A page of transactions with the total row count.";
    }
}

public sealed class GetTransactionsEndpoint(ITransactionQueryService transactionService)
    : Endpoint<GetTransactionsRequest, PagedResponse<TransactionResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Transactions);
        Group<TransactionsGroup>();
    }

    public override async Task HandleAsync(GetTransactionsRequest req, CancellationToken ct) =>
        await Send.OkAsync(await transactionService.GetPageAsync(req, ct), ct);
}

public enum TransactionSortField
{
    Date,
    Description,
    Category,
    Account,
    Amount,
}
