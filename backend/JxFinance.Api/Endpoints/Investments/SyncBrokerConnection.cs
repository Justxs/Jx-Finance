using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Shared;

namespace JxFinance.Endpoints.Investments.SyncBrokerConnection;

public sealed class SyncBrokerConnectionSummary : Summary<SyncBrokerConnectionEndpoint>
{
    public SyncBrokerConnectionSummary()
    {
        Summary = "Download and import the Flex Query report now";
        Description = "Asks Interactive Brokers to run the stored Flex Query, waits for it, and imports it the same way "
            + "as an uploaded file. Can take up to a minute.";
        Responses[200] = "Counts of what was imported.";
        Responses[400] = "Interactive Brokers rejected the token or query, or the report could not be imported.";
        Responses[404] = "No connection on that account.";
        Responses[409] = "A security in the report kept colliding with one created at the same time. Nothing was imported; retry.";
    }
}

public sealed class SyncBrokerConnectionEndpoint(IBrokerImportService importService)
    : EndpointWithoutRequest<BrokerImportResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Investments + "/connections/{accountId}/sync");
        Group<InvestmentsGroup>();
        Description(d => d.ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkOrProblemAsync(await importService.SyncAsync(Route<Guid>("accountId"), ct), ct);
}
