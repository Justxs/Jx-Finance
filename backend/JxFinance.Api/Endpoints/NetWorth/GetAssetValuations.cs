using JxFinance.Endpoints.NetWorth.Interfaces;
using JxFinance.Endpoints.NetWorth.Shared;

namespace JxFinance.Endpoints.NetWorth.GetAssetValuations;

public sealed record GetAssetValuationsRequest(Guid Id);

public sealed class GetAssetValuationsSummary : Summary<GetAssetValuationsEndpoint, GetAssetValuationsRequest>
{
    public GetAssetValuationsSummary()
    {
        Summary = "List the valuations of an asset";
        Description = "Returns the dated valuations of an asset, newest first. Each is a value set by hand for one date, "
            + "in the currency of the asset. Depreciation writes no valuations: it is computed from them on every read.";
        Params["id"] = "The asset id.";
        Responses[200] = "The valuations, newest first.";
        Responses[404] = "No such asset belongs to the signed-in user.";
    }
}

public sealed class GetAssetValuationsEndpoint(IAssetService assetService)
    : Endpoint<GetAssetValuationsRequest, IReadOnlyList<AssetValuationResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Assets + "/{id}/valuations");
        Group<NetWorthGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(GetAssetValuationsRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await assetService.GetValuationsAsync(req.Id, ct), ct);
}
