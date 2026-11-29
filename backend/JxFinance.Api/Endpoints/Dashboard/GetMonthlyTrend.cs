using JxFinance.Common.SettleUp;
using JxFinance.Endpoints.Dashboard.Interfaces;
using JxFinance.Endpoints.Dashboard.Shared;

namespace JxFinance.Endpoints.Dashboard.GetMonthlyTrend;

public sealed class GetMonthlyTrendRequest
{
    public int Months { get; init; } = 6;

    public string? Month { get; init; }

    public SpendingShare? Share { get; init; }
}

public sealed class GetMonthlyTrendValidator : Validator<GetMonthlyTrendRequest>
{
    public GetMonthlyTrendValidator()
    {
        RuleFor(r => r.Month).IsMonth();
    }
}

public sealed class GetMonthlyTrendSummary : Summary<GetMonthlyTrendEndpoint, GetMonthlyTrendRequest>
{
    public GetMonthlyTrendSummary()
    {
        Summary = "Get the monthly income and expense trend";
        Description = "Returns income and expense totals per month, oldest first, ending with the "
            + "requested month. Months with no activity are still present with zero totals so the chart "
            + "keeps an even x-axis. While the investments feature is on, the totals include investment "
            + "dividends and interest as income and withholding tax and standalone fees as expense.";
        RequestParam(r => r.Months, "How many months to include, counting back from the last one. Defaults to 6.");
        RequestParam(r => r.Month, "Last month to include as YYYY-MM. Defaults to the current month.");
        RequestParam(
            r => r.Share,
            "How to count an expense split with a household or with people: full, the default, counts it at its whole amount; mine counts "
                + "it at your own share, your part of what you paid and your share of a household split another member paid, which is dated "
                + "on the split's date while you cannot see its transaction.");
        Responses[200] = "One entry per month in the requested window.";
        Responses[400] = "Validation failed: month.invalid, the month is not a YYYY-MM value between 2000 and 2999.";
    }
}

public sealed class GetMonthlyTrendEndpoint(IDashboardService dashboardService)
    : Endpoint<GetMonthlyTrendRequest, MonthlyTrendResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Dashboard + "/monthly-trend");
        Group<DashboardGroup>();
    }

    public override async Task HandleAsync(GetMonthlyTrendRequest req, CancellationToken ct) =>
        await Send.OkAsync(await dashboardService.GetMonthlyTrendAsync(req.Months, req.Month, req.Share ?? SpendingShare.Full, ct), ct);
}
