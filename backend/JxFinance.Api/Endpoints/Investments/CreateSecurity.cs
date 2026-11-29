using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Investments.CreateSecurity;

public sealed class CreateSecuritySummary : Summary<CreateSecurityEndpoint, SaveSecurityRequest>
{
    public CreateSecuritySummary()
    {
        Summary = "Add a security";
        Description = "Adds a stock, ETF, fund, bond or other instrument that trades can refer to. Open to every signed-in "
            + "user, because recording a first trade needs it. Symbol and currency together must be unique; the "
            + "operation only ever adds, it never changes an existing security. Only an administrator may set a price "
            + "source; anyone else leaves it at none.";
        RequestParam(r => r.LastPriceDate, "Defaults to today when a price is given without a date. Not in the future. The price is recorded in the price history; one dated before the last known price leaves the last known price alone.");
        RequestParam(r => r.PriceSource, SecurityPriceSourceText.Source);
        RequestParam(r => r.PriceSymbol, SecurityPriceSourceText.Symbol);
        Responses[200] = "The security.";
        Responses[400] = "Invalid details, range.invalid for Kraken on a security that is not crypto in EUR, or marketPrices.keyRequired for EODHD without a saved key.";
        Responses[403] = "access.forbidden: a price source set by someone who is not an administrator.";
        Responses[409] = "A security with this symbol and currency already exists.";
    }
}

public sealed class CreateSecurityEndpoint(ISecurityService securityService) : Endpoint<SaveSecurityRequest, SecurityResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Investments + "/securities");
        Group<InvestmentsGroup>();
        Description(d => d.ProducesProblemDetails(403));
    }

    public override async Task HandleAsync(SaveSecurityRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await securityService.CreateSecurityAsync(req, User.IsInRole(AppRoles.Admin), ct), ct);
}
