using JxFinance.Endpoints.NetWorth.Interfaces;

namespace JxFinance.Endpoints.NetWorth.DeleteAssetValuation;

public sealed record DeleteAssetValuationRequest(Guid Id, DateOnly Date);

public sealed class DeleteAssetValuationSummary : Summary<DeleteAssetValuationEndpoint, DeleteAssetValuationRequest>
{
    public DeleteAssetValuationSummary()
    {
        Summary = "Delete a valuation of an asset";
        Description = "Removes the valuation recorded for one date for good; it does not go to the trash. The current "
            + "value of the asset becomes the newest remaining valuation. The last valuation cannot be deleted.";
        Params["id"] = "The asset id.";
        Params["date"] = "The date of the valuation, as yyyy-MM-dd.";
        Responses[204] = "Deleted.";
        Responses[400] = "asset.lastValuation when this is the only valuation of the asset.";
        Responses[404] = "No such asset belongs to the signed-in user, or no valuation is recorded for that date.";
    }
}

public sealed class DeleteAssetValuationEndpoint(IAssetService assetService) : Endpoint<DeleteAssetValuationRequest>
{
    public override void Configure()
    {
        Delete(ApiRoutes.Assets + "/{id}/valuations/{date}");
        Group<NetWorthGroup>();
        Description(d => d.ProducesProblemDetails(400).ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(DeleteAssetValuationRequest req, CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await assetService.DeleteValuationAsync(req, ct), ct);
}
