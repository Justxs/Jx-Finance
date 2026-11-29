using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Shared;

namespace JxFinance.Endpoints.Investments.GetBrokerConnections;

public sealed class GetBrokerConnectionsSummary : Summary<GetBrokerConnectionsEndpoint>
{
    public GetBrokerConnectionsSummary()
    {
        Summary = "List your Interactive Brokers connections";
        Description = "One connection per account. The Flex token is write-only and never returned.";
        Responses[200] = "Your connections with the time and outcome of the last sync.";
    }
}

public sealed class GetBrokerConnectionsEndpoint(IBrokerImportService importService)
    : EndpointWithoutRequest<IReadOnlyList<BrokerConnectionResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Investments + "/connections");
        Group<InvestmentsGroup>();
        Metadata(TokenReadable.No);
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await importService.GetConnectionsAsync(ct), ct);
}
