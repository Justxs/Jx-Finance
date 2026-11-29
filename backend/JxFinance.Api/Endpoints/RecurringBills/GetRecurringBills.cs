using JxFinance.Endpoints.RecurringBills.Interfaces;
using JxFinance.Endpoints.RecurringBills.Shared;

namespace JxFinance.Endpoints.RecurringBills.GetRecurringBills;

public sealed class GetRecurringBillsSummary : Summary<GetRecurringBillsEndpoint>
{
    public GetRecurringBillsSummary()
    {
        Summary = "List recurring entries";
        Description = "Returns your scheduled expenses, income and transfers, each with its shape, its "
            + "cadence and the date it next falls due. Inactive schedules are included so they can be "
            + "reactivated.";
        Responses[200] = "The recurring entries belonging to the signed-in user.";
    }
}

public sealed class GetRecurringBillsEndpoint(IRecurringBillService recurringBillService)
    : EndpointWithoutRequest<IReadOnlyList<RecurringBillResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.RecurringBills);
        Group<RecurringBillsGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await recurringBillService.GetAllAsync(ct), ct);
}
