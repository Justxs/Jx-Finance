using JxFinance.Endpoints.TransactionGroups.Interfaces;

namespace JxFinance.Endpoints.TransactionGroups.RemoveFromTransactionGroup;

public sealed class RemoveFromTransactionGroupSummary : Summary<RemoveFromTransactionGroupEndpoint>
{
    public RemoveFromTransactionGroupSummary()
    {
        Summary = "Remove a transaction from a group";
        Description = "Takes one transaction out of a group you can see, a shared one included, so the ledger shows it as an ordinary row again. "
            + "The group stays, even with a single member left.";
        Params["id"] = "The group id.";
        Params["transactionId"] = "The transaction to take out.";
        Responses[204] = "The transaction is no longer in the group.";
        Responses[404] = "You have no such group, or the transaction is not visible or not in it.";
    }
}

public sealed class RemoveFromTransactionGroupEndpoint(ITransactionGroupService groupService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Delete(ApiRoutes.TransactionGroups + "/{id}/members/{transactionId}");
        Group<TransactionGroupsGroup>();
        Description(d => d.Produces(StatusCodes.Status204NoContent).ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(
            await groupService.RemoveAsync(Route<Guid>("id"), Route<Guid>("transactionId"), ct),
            ct);
}
