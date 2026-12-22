using JxFinance.Common.Mcp;

namespace JxFinance.Endpoints.Ping.GetPing;

public sealed record GetPingResponse(string Message, DateTimeOffset UtcNow);

public sealed class GetPingSummary : Summary<GetPingEndpoint>
{
    public GetPingSummary()
    {
        Summary = "Ping the API";
        Description = "Answers with a fixed message and the server time in UTC. It touches no database "
            + "and needs no session, so it checks that the process is up and serving. For a check that "
            + "includes the database, use /health instead.";
        Responses[200] = "The API is serving requests.";
    }
}

public sealed class GetPingEndpoint(IClock clock)
    : EndpointWithoutRequest<GetPingResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Ping);
        Group<DiagnosticsGroup>();
        Metadata(NotAnMcpTool.Instance);
        AllowAnonymous();
    }

    public override Task HandleAsync(CancellationToken ct) =>
        Send.OkAsync(new GetPingResponse("pong", clock.UtcNow), ct);
}
