using FluentValidation;
using JxFinance.Common.Mcp;
using JxFinance.Common.Settings;
using JxFinance.Domain.Settings;
using JxFinance.Domain.Transactions;
using JxFinance.Endpoints.Transactions.Interfaces;

namespace JxFinance.Endpoints.Transactions.GetPlaces;

public sealed class GetPlacesRequest
{
    public string? Search { get; init; }

    public decimal? Lat { get; init; }

    public decimal? Lon { get; init; }

    public bool? Own { get; init; }
}

public sealed record PlaceSuggestionResponse(string Name, int Count, decimal? Latitude, decimal? Longitude, bool Nearby)
{
    public const int MaxItems = 20;
}

public sealed class GetPlacesValidator : Validator<GetPlacesRequest>
{
    public GetPlacesValidator()
    {
        RuleFor(r => r.Search).HasMaxLength(TransactionPlace.MaxLength);
        RuleFor(r => r.Lat)
            .Must((r, lat) => TransactionPlace.IsValidPair(lat, r.Lon))
            .WithErrorCode(ErrorCodes.TransactionLocationInvalid)
            .WithMessage("Send lat from -90 to 90 and lon from -180 to 180 together, or neither.");
    }
}

public sealed class GetPlacesSummary : Summary<GetPlacesEndpoint, GetPlacesRequest>
{
    public GetPlacesSummary()
    {
        Summary = "Suggest places used before";
        Description = "Answers up to 20 distinct places of the transactions you can see, narrowed by the active household, "
            + "most used first. Places that differ only in case or surrounding spaces are one entry, named by the newest spelling, "
            + "with the number of transactions and the average of the coordinates stored with them (null when none has any). "
            + "With lat and lon, the nearest place within 150 metres comes first with nearby true, so a position taken in a shop "
            + "can be named after the shop. With own true it answers every place of the transactions you entered, by name, "
            + "which is the list a rename or merge works on. Nothing is looked up outside the installation. Needs the locations feature.";
        RequestParam(r => r.Search, "Optional text the place must contain, ignoring case, at most 120 characters.");
        RequestParam(r => r.Lat, "Optional latitude from -90 to 90, sent together with lon.");
        RequestParam(r => r.Lon, "Optional longitude from -180 to 180, sent together with lat.");
        RequestParam(r => r.Own, "Optional; true answers all places of the transactions you entered, ordered by name, instead of the 20 most used you can see.");
        Responses[200] = "The suggested places.";
        Responses[400] = "Validation failed, or lat and lon are out of range or come alone (transaction.locationInvalid).";
        Responses[404] = "The locations feature is switched off (feature.disabled).";
    }
}

public sealed class GetPlacesEndpoint(IPlaceService placeService)
    : Endpoint<GetPlacesRequest, IReadOnlyList<PlaceSuggestionResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Transactions + "/places");
        Group<TransactionsGroup>();
        Metadata(NotAnMcpTool.Instance);
        Metadata(new RequiresFeature(Feature.Locations));
    }

    public override async Task HandleAsync(GetPlacesRequest req, CancellationToken ct) =>
        await Send.OkAsync(await placeService.GetSuggestionsAsync(req, ct), ct);
}
