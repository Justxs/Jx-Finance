using JxFinance.Common.Json;
using JxFinance.Common.Mcp;
using JxFinance.Common.OpenApi;
using JxFinance.Endpoints.Transactions.GetTransactions;
using JxFinance.Endpoints.Transactions.Interfaces;
using JxFinance.Endpoints.Transactions.Shared;

namespace JxFinance.Endpoints.Transactions.GetLedger;

public sealed class GetLedgerRequest : TransactionFilterRequest, IPagedRequest
{
    public int Page { get; init; } = 1;

    public int PageSize { get; init; } = 20;

    public TransactionSortField? Sort { get; init; }

    public SortDirection? Direction { get; init; }
}

public enum LedgerItemKind
{
    Transaction,
    Group,
}

public sealed record LedgerItemResponse(LedgerItemKind Kind, TransactionResponse? Transaction, TransactionGroupSummary? Group);

public sealed record TransactionGroupSummary(
    Guid Id,
    string Name,
    DateOnly FirstDate,
    DateOnly LastDate,
    int MemberCount,
    int MatchingCount,
    [property: Money] decimal NetReportingAmount,
    Scope Scope,
    Guid? HouseholdId,
    bool IsMine);

public sealed class GetLedgerValidator : TransactionFilterValidator<GetLedgerRequest>;

public sealed class GetLedgerSummary : Summary<GetLedgerEndpoint, GetLedgerRequest>
{
    public GetLedgerSummary()
    {
        Summary = "List the ledger with transaction groups folded";
        Description = "Returns a page of the ledger in which the members of each of your transaction groups are folded into one "
            + "item of kind Group, and every other transaction is an item of kind Transaction. Filters apply to the members: a "
            + "group appears when at least one member matches, and its matchingCount, date range and net count only the "
            + "matching members, while memberCount counts them all. The net is the sum of the members' reporting amounts with "
            + "income positive. Sorting by date places a group at its newest matching member, by amount at the size of its "
            + "net, by description at its name, and by category or account after every transaction, by name. The total counts "
            + "ledger items, not transactions; GET /api/transactions/summary still counts transactions. A group is personal, so "
            + "a housemate sees its members on a shared account as ordinary transactions. GET /api/transactions is unchanged "
            + "and never folds anything.";
        this.DescribePaging();
        this.DescribeTransactionFilter();
        Responses[200] = "A page of ledger items with the total item count.";
    }
}

public sealed class GetLedgerEndpoint(ITransactionQueryService transactionService)
    : Endpoint<GetLedgerRequest, PagedResponse<LedgerItemResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Transactions + "/ledger");
        Group<TransactionsGroup>();
        Metadata(NotAnMcpTool.Instance);
    }

    public override async Task HandleAsync(GetLedgerRequest req, CancellationToken ct) =>
        await Send.OkAsync(await transactionService.GetLedgerPageAsync(req, ct), ct);
}
