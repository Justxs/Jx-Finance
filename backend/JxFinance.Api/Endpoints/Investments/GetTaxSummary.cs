using FluentValidation;
using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Shared;

namespace JxFinance.Endpoints.Investments.GetTaxSummary;

public sealed class GetTaxSummaryRequest
{
    public int? Year { get; init; }

    public string? AccountIds { get; init; }
}

public sealed class GetTaxSummaryValidator : Validator<GetTaxSummaryRequest>
{
    public const int FirstYear = 1900;
    public const int LastYear = 2999;
    public const int MaxAccounts = 50;

    public GetTaxSummaryValidator()
    {
        RuleFor(r => r.Year)
            .Must(year => year is null or (>= FirstYear and <= LastYear))
            .WithErrorCode(ErrorCodes.RangeInvalid)
            .WithMessage($"year must be between {FirstYear} and {LastYear}.");

        RuleFor(r => r.AccountIds)
            .Must(ids => GuidList.IsWellFormed(ids, MaxAccounts))
            .WithErrorCode(ErrorCodes.TextInvalidFormat)
            .WithMessage($"accountIds must be up to {MaxAccounts} account ids separated by commas.");
    }
}

public sealed class GetTaxSummarySummary : Summary<GetTaxSummaryEndpoint, GetTaxSummaryRequest>
{
    public GetTaxSummarySummary()
    {
        Summary = "Get the yearly investment tax summary";
        Description = "Returns one calendar year of recorded investment activity on the accounts the caller can see: "
            + "every disposal, a sale or the cash part of a merger, with its proceeds, first-in-first-out cost basis, gain or loss and the acquisition date, "
            + "quantity and cost of each lot it consumed, and every dividend, interest, withholding tax and standalone "
            + "fee of that year. Every amount is given both in the currency it was recorded in and in the reporting "
            + "currency at the rate frozen on the entry's date; withholding tax and fees are reported as positive "
            + "amounts paid. AvailableYears lists the years that hold anything, newest first, and Year falls back to the "
            + "newest of them, or to the current year when nothing is recorded. A year with nothing recorded answers an "
            + "empty summary rather than an error. This is a summary of recorded data, not tax advice: no tax, "
            + "allowance or rate is applied.";
        RequestParam(r => r.Year, "The calendar year to report. Defaults to the newest year that holds anything.");
        RequestParam(
            r => r.AccountIds,
            "Up to 50 account ids separated by commas. Defaults to every account the caller can see.");
        Responses[200] = "The summary of the year.";
    }
}

public sealed class GetTaxSummaryEndpoint(ITaxSummaryService taxSummaryService)
    : Endpoint<GetTaxSummaryRequest, TaxSummaryResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Investments + "/tax-summary");
        Group<InvestmentsGroup>();
    }

    public override async Task HandleAsync(GetTaxSummaryRequest req, CancellationToken ct) =>
        await Send.OkAsync(await taxSummaryService.GetAsync(req, ct), ct);
}
