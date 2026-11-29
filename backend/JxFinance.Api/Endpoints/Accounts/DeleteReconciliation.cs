using JxFinance.Endpoints.Accounts.Interfaces;

namespace JxFinance.Endpoints.Accounts.DeleteReconciliation;

public sealed record DeleteReconciliationRequest(Guid Id, Guid ReconciliationId);

public sealed class DeleteReconciliationSummary : Summary<DeleteReconciliationEndpoint, DeleteReconciliationRequest>
{
    public DeleteReconciliationSummary()
    {
        Summary = "Delete a reconciliation of an account";
        Description = "Removes a recorded statement balance for good. It does not go to the trash and is not audited, "
            + "because it moves no money and can be typed again.";
        Params["id"] = "The account id.";
        Params["reconciliationId"] = "The reconciliation id.";
        Responses[204] = "Deleted.";
        Responses[404] = "No such reconciliation is recorded on an account visible to the signed-in user.";
    }
}

public sealed class DeleteReconciliationEndpoint(IReconciliationService reconciliationService)
    : Endpoint<DeleteReconciliationRequest>
{
    public override void Configure()
    {
        Delete(ApiRoutes.Accounts + "/{id}/reconciliations/{reconciliationId}");
        Group<AccountsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(DeleteReconciliationRequest req, CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await reconciliationService.DeleteAsync(req.Id, req.ReconciliationId, ct), ct);
}
