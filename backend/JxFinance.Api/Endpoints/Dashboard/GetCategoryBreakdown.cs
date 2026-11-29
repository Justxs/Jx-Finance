using JxFinance.Common.SettleUp;
using JxFinance.Endpoints.Dashboard.Interfaces;
using JxFinance.Endpoints.Dashboard.Shared;

namespace JxFinance.Endpoints.Dashboard.GetCategoryBreakdown;

public sealed class GetCategoryBreakdownRequest
{
    public string? Month { get; init; }

    public SpendingShare? Share { get; init; }
}

public sealed class GetCategoryBreakdownValidator : Validator<GetCategoryBreakdownRequest>
{
    public GetCategoryBreakdownValidator()
    {
        RuleFor(r => r.Month).IsMonth();
    }
}

public sealed class GetCategoryBreakdownSummary : Summary<GetCategoryBreakdownEndpoint, GetCategoryBreakdownRequest>
{
    public GetCategoryBreakdownSummary()
    {
        Summary = "Get spending split by category";
        Description = "Returns expenses for one month grouped by category, ordered by amount, for the "
            + "dashboard pie chart. Split transactions contribute to each of their lines separately. While "
            + "the investments feature is on, withholding tax and standalone fees from the investment "
            + "ledger arrive as one entry with categoryId null and syntheticGroup investmentTaxesAndFees; "
            + "localize its name and do not link it to a category. Every other entry has syntheticGroup null. "
            + "Each entry also carries comparisonAmount, the same category in the previous month, and an entry "
            + "appears when either month had spending. On the current month, which has not ended, the previous "
            + "month is cut to the same number of days, so the 1st to the 12th is compared with the 1st to the "
            + "12th; comparisonStart and comparisonEnd give the compared days.";
        RequestParam(r => r.Month, "Month to report on as YYYY-MM. Defaults to the current month.");
        RequestParam(
            r => r.Share,
            "How to count an expense split with a household or with people: full, the default, counts it at its whole amount; mine counts "
                + "it at your own share, your part of what you paid and your share of a household split another member paid, which is dated "
                + "on the split's date while you cannot see its transaction.");
        Responses[200] = "One entry per category that had spending in the month.";
        Responses[400] = "Validation failed: month.invalid, the month is not a YYYY-MM value between 2000 and 2999.";
    }
}

public sealed class GetCategoryBreakdownEndpoint(IDashboardService dashboardService)
    : Endpoint<GetCategoryBreakdownRequest, CategoryBreakdownResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Dashboard + "/category-breakdown");
        Group<DashboardGroup>();
    }

    public override async Task HandleAsync(GetCategoryBreakdownRequest req, CancellationToken ct) =>
        await Send.OkAsync(await dashboardService.GetCategoryBreakdownAsync(req.Month, req.Share ?? SpendingShare.Full, ct), ct);
}
