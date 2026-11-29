using JxFinance.Endpoints.NetWorth.Interfaces;

namespace JxFinance.Endpoints.NetWorth.DeleteAsset;

public sealed class DeleteAssetSummary : Summary<DeleteAssetEndpoint>
{
    public DeleteAssetSummary()
    {
        Summary = "Delete an asset";
        Description = "Stops tracking the asset. Snapshots already recorded keep the value it had.";
        Params["id"] = "The asset id.";
        Responses[204] = "The asset is gone.";
        Responses[404] = "No such asset belongs to the signed-in user.";
    }
}

public sealed class DeleteAssetEndpoint(IAssetService assetService) : DeleteEndpoint
{
    public override void Configure()
    {
        Delete(ApiRoutes.Assets + "/{id}");
        Group<NetWorthGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    protected override Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken ct) =>
        assetService.DeleteAssetAsync(id, ct);
}
