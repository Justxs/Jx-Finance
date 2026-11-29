using JxFinance.Endpoints.NetWorth.Interfaces;
using JxFinance.Endpoints.NetWorth.Shared;

namespace JxFinance.Endpoints.NetWorth.GetNetWorthHistory;

public sealed class GetNetWorthHistorySummary : Summary<GetNetWorthHistoryEndpoint>
{
    public GetNetWorthHistorySummary()
    {
        Summary = "Get the net worth history";
        Description = "Returns the snapshots taken by the nightly background job, oldest first. "
            + "Snapshots are only written while the job runs, so a freshly seeded instance can answer "
            + "with an empty series. A snapshot taken in an earlier reporting currency is converted at the rate of its "
            + "date, and left out when no rate is known.";
        Responses[200] = "The recorded snapshots.";
    }
}

public sealed class GetNetWorthHistoryEndpoint(INetWorthService netWorthService)
    : EndpointWithoutRequest<NetWorthHistoryResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.NetWorth + "/history");
        Group<NetWorthGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await netWorthService.GetHistoryAsync(ct), ct);
}
