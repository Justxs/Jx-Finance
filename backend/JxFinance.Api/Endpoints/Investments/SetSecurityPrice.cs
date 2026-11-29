using FluentValidation;
using JxFinance.Common.Json;
using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Investments.SetSecurityPrice;

public sealed record SetSecurityPriceRequest(
    Guid Id,
    [property: Quantity] decimal? LastPrice,
    DateOnly? LastPriceDate = null);

public sealed class SetSecurityPriceValidator : Validator<SetSecurityPriceRequest>
{
    public SetSecurityPriceValidator()
    {
        RuleFor(r => r.LastPrice).IsPresent();
        RuleFor(r => r.LastPrice)
            .IsNonNegativeQuantity()
            .WithMessage("Price must be a decimal of 0 or more with at most 8 decimal places.");
        RuleFor(r => r.LastPriceDate)
            .IsNotInFuture(() => Resolve<IClock>().Today)
            .WithMessage("The price date cannot be in the future.");
    }
}

public sealed class SetSecurityPriceSummary : Summary<SetSecurityPriceEndpoint, SetSecurityPriceRequest>
{
    public SetSecurityPriceSummary()
    {
        Summary = "Record a price of a security";
        Description = "Records the price for one date by hand, replacing a price already recorded for that date. "
            + "Securities are shared by every user of the installation, so this is open only to a user who currently "
            + "holds the security on an account they can see, and to administrators. The last known price of the "
            + "security follows the newest date: a price for an earlier date adds a history point and leaves the last "
            + "known price alone. A broker import records the mark price of its report date the same way.";
        RequestParam(r => r.LastPriceDate, "Defaults to today in the installation time zone. Not in the future.");
        Responses[200] = "The security with its last known price.";
        Responses[403] = "The caller holds no open position in this security and is not an administrator.";
        Responses[404] = "No such security.";
        Responses[409] = "Someone else recorded a price for the same date at the same moment. Try again.";
    }
}

public sealed class SetSecurityPriceEndpoint(ISecurityPriceService priceService)
    : Endpoint<SetSecurityPriceRequest, SecurityResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Investments + "/securities/{id:guid}/price");
        Group<InvestmentsGroup>();
        Description(d => d.ProducesProblemDetails(403).ProducesProblemDetails(404).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(SetSecurityPriceRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await priceService.SetPriceAsync(req, User.IsInRole(AppRoles.Admin), ct), ct);
}
