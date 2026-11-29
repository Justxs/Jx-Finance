using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Investments.UpdateSecurity;

public sealed class UpdateSecuritySummary : Summary<UpdateSecurityEndpoint, SaveSecurityRequest>
{
    public UpdateSecuritySummary()
    {
        Summary = "Update the details of a security";
        Description = "Changes symbol, name, ISIN, exchange, type, currency or price source, and optionally the price. "
            + "Securities are shared by every user of the installation, so only an administrator may change them; anyone "
            + "who holds the security sets its price through the price operation instead. The currency cannot change "
            + "once the security has transactions. Changing the price source or symbol clears the last fetch result, "
            + "and the next fetch fills the history from the first trade.";
        RequestParam(r => r.LastPriceDate, "Defaults to today when a price is given without a date. Not in the future. The price is recorded in the price history; one dated before the last known price leaves the last known price alone.");
        RequestParam(r => r.PriceSource, SecurityPriceSourceText.Source);
        RequestParam(r => r.PriceSymbol, SecurityPriceSourceText.Symbol);
        Responses[200] = "The security.";
        Responses[400] = "Invalid details, range.invalid for Kraken on a security that is not crypto in EUR, or marketPrices.keyRequired for EODHD without a saved key.";
        Responses[403] = "The caller is not an administrator.";
        Responses[404] = "No such security.";
        Responses[409] = "Another security already has this symbol and currency.";
    }
}

public sealed class UpdateSecurityEndpoint(ISecurityService securityService) : Endpoint<SaveSecurityRequest, SecurityResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Investments + "/securities/{id:guid}");
        Group<InvestmentsGroup>();
        Roles(AppRoles.Admin);
        Description(d => d.ProducesProblemDetails(404).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(SaveSecurityRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await securityService.UpdateSecurityAsync(req, ct), ct);
}
