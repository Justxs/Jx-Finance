using JxFinance.Common.Json;
using JxFinance.Common.RecurringBills;
using JxFinance.Domain.RecurringBills;
using JxFinance.Endpoints.RecurringBills.Interfaces;

namespace JxFinance.Endpoints.RecurringBills.GetRecurringTotals;

public sealed record RecurringTotalsResponse(
    [property: Money] decimal MonthlyOut,
    [property: Money] decimal YearlyOut,
    [property: Money] decimal MonthlyIn,
    [property: Money] decimal YearlyIn,
    bool Partial,
    int Unpriced,
    IReadOnlyList<Guid> PossiblyCancelled);

public sealed class GetRecurringTotalsSummary : Summary<GetRecurringTotalsEndpoint>
{
    public GetRecurringTotalsSummary()
    {
        Summary = "Sum what recurring entries cost a month and a year";
        Description = "Adds up your active expense entries (monthlyOut, yearlyOut) and, separately, your active income "
            + "entries (monthlyIn, yearlyIn) in the reporting currency at the newest exchange rate. A weekly entry counts "
            + $"{RecurringCost.TimesPerYear(RecurringBillCadence.Weekly)} times a year, a monthly one 12, "
            + "a quarterly one 4 and a yearly one once, and a month is a twelfth of the year. A variable entry counts at the "
            + $"median of its newest {RecurringEstimate.SampleSize} matching rows within {RecurringEstimate.LookBackMonths} "
            + "months. Transfers count in none of the figures. partial is true when an estimate or an amount without a fresh "
            + "rate is inside a figure, and unpriced counts the entries left out for want of an amount. possiblyCancelled "
            + $"lists the active expense entries whose last {RecurringLapse.MissedCycles} past occurrences no ledger row paid, "
            + "matched as the calendar matches them. Nothing is stored. Needs the recurringBills feature.";
        Responses[200] = "The month and year totals and the entries that may have been cancelled.";
    }
}

public sealed class GetRecurringTotalsEndpoint(IRecurringBillScheduleService schedule)
    : EndpointWithoutRequest<RecurringTotalsResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.RecurringBills + "/totals");
        Group<RecurringBillsGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await schedule.GetTotalsAsync(ct), ct);
}
