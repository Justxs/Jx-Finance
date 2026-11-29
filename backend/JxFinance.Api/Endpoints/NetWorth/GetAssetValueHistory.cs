using JxFinance.Common.OpenApi;
using JxFinance.Endpoints.NetWorth.Interfaces;
using JxFinance.Endpoints.NetWorth.Shared;

namespace JxFinance.Endpoints.NetWorth.GetAssetValueHistory;

public sealed class GetAssetValueHistoryRequest
{
    public Guid Id { get; init; }

    public DateOnly? From { get; init; }

    public DateOnly? To { get; init; }
}

public sealed class GetAssetValueHistoryValidator : Validator<GetAssetValueHistoryRequest>
{
    public GetAssetValueHistoryValidator()
    {
        RuleFor(r => r.From).IsNotAfter(r => r.To);
    }
}

public sealed class GetAssetValueHistorySummary : Summary<GetAssetValueHistoryEndpoint, GetAssetValueHistoryRequest>
{
    public GetAssetValueHistorySummary()
    {
        Summary = "Get the value of an asset over time";
        Description = "Returns the value of an asset for a series of dates, in its own currency. Nothing is stored: each "
            + "value is the latest valuation on or before the date, less the straight-line depreciation since then when "
            + "the asset depreciates. The series is daily for ranges up to about three months, weekly up to two years and "
            + "monthly beyond, always ends on the last date of the range, and also holds every valuation date in the "
            + "range, marked with isValuation. Dates before the first valuation have no point.";
        Params["id"] = "The asset id.";
        RequestParam(r => r.From, "First date of the range. Defaults to the first valuation.");
        RequestParam(r => r.To, "Last date of the range. Defaults to today and is never later than today.");
        Responses[200] = "The points, oldest first.";
        Responses[400] = SummaryText.ValidationFailed;
        Responses[404] = "No such asset belongs to the signed-in user.";
    }
}

public sealed class GetAssetValueHistoryEndpoint(IAssetService assetService)
    : Endpoint<GetAssetValueHistoryRequest, AssetValueHistoryResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Assets + "/{id}/value-history");
        Group<NetWorthGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(GetAssetValueHistoryRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await assetService.GetValueHistoryAsync(req, ct), ct);
}
