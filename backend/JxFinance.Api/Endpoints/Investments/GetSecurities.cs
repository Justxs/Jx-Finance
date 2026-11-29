using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Shared;

namespace JxFinance.Endpoints.Investments.GetSecurities;

public sealed class GetSecuritiesRequest
{
    public string? Search { get; init; }
}

public sealed class GetSecuritiesSummary : Summary<GetSecuritiesEndpoint, GetSecuritiesRequest>
{
    public GetSecuritiesSummary()
    {
        Summary = "List securities";
        Description = "Securities are shared by everyone on the installation, because a price is the same for all holders.";
        RequestParam(r => r.Search, "Matches symbol, name or ISIN.");
        Responses[200] = "Matching securities ordered by symbol.";
    }
}

public sealed class GetSecuritiesEndpoint(IInvestmentService investmentService)
    : Endpoint<GetSecuritiesRequest, IReadOnlyList<SecurityResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Investments + "/securities");
        Group<InvestmentsGroup>();
    }

    public override async Task HandleAsync(GetSecuritiesRequest req, CancellationToken ct) =>
        await Send.OkAsync(await investmentService.GetSecuritiesAsync(req, ct), ct);
}
