using FluentValidation;
using JxFinance.Common.Json;
using JxFinance.Common.OpenApi;
using JxFinance.Domain.NetWorth;
using JxFinance.Endpoints.NetWorth.Interfaces;
using JxFinance.Endpoints.NetWorth.Shared;

namespace JxFinance.Endpoints.NetWorth.SetAssetValuation;

public sealed record SetAssetValuationRequest(
    Guid Id,
    DateOnly Date,
    [property: Money(NotNull = true)] decimal? Value,
    string? Note = null);

public sealed class SetAssetValuationValidator : Validator<SetAssetValuationRequest>
{
    public SetAssetValuationValidator()
    {
        RuleFor(r => r.Date)
            .IsRequired()
            .IsNotInFuture(() => Resolve<IClock>().Today)
            .WithMessage("The valuation date cannot be in the future.");
        RuleFor(r => r.Value)
            .IsPresent()
            .IsNonNegativeMoney()
            .WithMessage("Value must be a non-negative decimal with at most 2 decimal places.");
        RuleFor(r => r.Note).HasMaxLength(AssetValuation.NoteMaxLength);
    }
}

public sealed class SetAssetValuationSummary : Summary<SetAssetValuationEndpoint, SetAssetValuationRequest>
{
    public SetAssetValuationSummary()
    {
        Summary = "Record a valuation of an asset";
        Description = "Records what the asset was worth on one date, replacing a valuation already recorded for that "
            + "date. The current value and as-of date of the asset follow the newest valuation, so a valuation for an "
            + "earlier date only adds history. On a depreciating asset a valuation on or after the start date restarts "
            + "the decline from that value at the same monthly amount. Net worth snapshots already taken are not rewritten.";
        Params["id"] = "The asset id.";
        Params["date"] = "The date of the valuation, as yyyy-MM-dd. Not in the future.";
        RequestParam(r => r.Value, "Decimal string with at most two decimal places, in the currency of the asset.");
        RequestParam(r => r.Note, "Optional, up to 200 characters, such as \"dealer quote\".");
        Responses[200] = "The asset with its new current value.";
        Responses[400] = SummaryText.ValidationFailed;
        Responses[404] = "No such asset belongs to the signed-in user.";
        Responses[409] = "Someone else recorded a valuation for the same date at the same moment. Try again.";
    }
}

public sealed class SetAssetValuationEndpoint(IAssetService assetService)
    : Endpoint<SetAssetValuationRequest, AssetResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Assets + "/{id}/valuations/{date}");
        Group<NetWorthGroup>();
        Description(d => d.ProducesProblemDetails(404).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(SetAssetValuationRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await assetService.SetValuationAsync(req, ct), ct);
}
