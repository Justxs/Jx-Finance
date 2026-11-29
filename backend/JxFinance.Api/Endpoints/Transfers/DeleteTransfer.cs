using JxFinance.Endpoints.Transfers.Interfaces;

namespace JxFinance.Endpoints.Transfers.DeleteTransfer;

public sealed class DeleteTransferSummary : Summary<DeleteTransferEndpoint>
{
    public DeleteTransferSummary()
    {
        Summary = "Delete a transfer";
        Description = "Reverses the transfer: both account balances go back to what they were before it.";
        Params["id"] = "The transfer id.";
        Responses[204] = "The transfer is gone and both balances are restored.";
        Responses[404] = "No such transfer is visible to the signed-in user.";
    }
}

public sealed class DeleteTransferEndpoint(ITransferService transferService) : DeleteEndpoint
{
    public override void Configure()
    {
        Delete(ApiRoutes.Transfers + "/{id}");
        Group<TransfersGroup>();
        Metadata(TokenWritable.Yes);
        Description(d => d.ProducesProblemDetails(404));
    }

    protected override Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken ct) =>
        transferService.DeleteAsync(id, ct);
}
