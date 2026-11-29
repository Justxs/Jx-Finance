using JxFinance.Common.Json;
using JxFinance.Common.OpenApi;
using JxFinance.Domain.NetWorth;
using JxFinance.Endpoints.NetWorth.Interfaces;
using JxFinance.Endpoints.NetWorth.Shared;

namespace JxFinance.Endpoints.NetWorth.UpdateAsset;

public sealed record UpdateAssetRequest(
    Guid Id,
    string Name,
    AssetType Type,
    [property: Money(NotNull = true)] decimal? CurrentValue,
    DateOnly AsOf,
    DepreciationInput? Depreciation = null,
    Scope Scope = Scope.Personal,
    Guid? HouseholdId = null) : IAssetInput;

public sealed class UpdateAssetValidator : AssetInputValidator<UpdateAssetRequest>;

public sealed class UpdateAssetSummary : Summary<UpdateAssetEndpoint, UpdateAssetRequest>
{
    public UpdateAssetSummary()
    {
        Summary = "Update an asset";
        Description = "Revalues, renames or sets the depreciation of an asset. A changed value or date records a "
            + "valuation for that date instead of overwriting the history. Net worth uses the new value from the next "
            + "read onwards; snapshots already taken keep the value that was current when they were written.";
        ExampleRequest = new UpdateAssetRequest(Guid.Empty, "Flat", AssetType.Property, 185000.00m, new DateOnly(2026, 9, 1));
        Params["id"] = "The asset id. Takes precedence over the id in the body.";
        RequestParam(r => r.Depreciation, CreateAsset.CreateAssetSummary.DepreciationText);
        Responses[200] = "The updated asset.";
        Responses[400] = SummaryText.ValidationFailed;
        Responses[404] = "No such asset belongs to the signed-in user.";
    }
}

public sealed class UpdateAssetEndpoint(IAssetService assetService) : Endpoint<UpdateAssetRequest, AssetResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Assets + "/{id}");
        Group<NetWorthGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateAssetRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await assetService.UpdateAssetAsync(req, ct), ct);
}
