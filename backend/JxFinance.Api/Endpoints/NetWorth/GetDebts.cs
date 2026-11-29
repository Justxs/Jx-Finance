using JxFinance.Endpoints.NetWorth.Interfaces;
using JxFinance.Endpoints.NetWorth.Shared;

namespace JxFinance.Endpoints.NetWorth.GetDebts;

public sealed class GetDebtsSummary : Summary<GetDebtsEndpoint>
{
    public GetDebtsSummary()
    {
        Summary = "List debts";
        Description = "Returns the debts you track, each with its outstanding amount, optional interest "
            + "rate, the date those figures are as of, the repayment terms when set, and payoffDate, the date of the last "
            + "scheduled payment when the terms are complete.";
        Responses[200] = "The debts belonging to the signed-in user.";
    }
}

public sealed class GetDebtsEndpoint(IDebtService debtService) : EndpointWithoutRequest<IReadOnlyList<DebtResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Debts);
        Group<NetWorthGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await debtService.GetDebtsAsync(ct), ct);
}
