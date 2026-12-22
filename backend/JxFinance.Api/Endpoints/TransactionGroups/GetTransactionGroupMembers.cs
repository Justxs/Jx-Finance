using JxFinance.Common.Mcp;
using JxFinance.Endpoints.TransactionGroups.Interfaces;
using JxFinance.Endpoints.TransactionGroups.Shared;
using JxFinance.Endpoints.Transactions.Shared;

namespace JxFinance.Endpoints.TransactionGroups.GetTransactionGroupMembers;

public sealed class GetTransactionGroupMembersRequest : TransactionFilterRequest
{
    public Guid Id { get; init; }
}

public sealed class GetTransactionGroupMembersValidator : TransactionFilterValidator<GetTransactionGroupMembersRequest>;

public sealed class GetTransactionGroupMembersSummary : Summary<GetTransactionGroupMembersEndpoint, GetTransactionGroupMembersRequest>
{
    public GetTransactionGroupMembersSummary()
    {
        Summary = "List the members of a group";
        Description = "Returns the members of a group you can see that match the same filters as the ledger, newest first, "
            + "so an expanded group row shows exactly the members that made it appear. The list is not paged: at most "
            + $"{BulkRules.MaxTransactions} members are returned, and truncated says whether more matched.";
        Params["id"] = "The group id.";
        this.DescribeTransactionFilter();
        Responses[200] = "The matching members.";
        Responses[404] = "You have no such group.";
    }
}

public sealed class GetTransactionGroupMembersEndpoint(ITransactionGroupService groupService)
    : Endpoint<GetTransactionGroupMembersRequest, GroupMembersResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.TransactionGroups + "/{id}/members");
        Group<TransactionGroupsGroup>();
        Metadata(NotAnMcpTool.Instance);
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(GetTransactionGroupMembersRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await groupService.GetMembersAsync(req, ct), ct);
}
