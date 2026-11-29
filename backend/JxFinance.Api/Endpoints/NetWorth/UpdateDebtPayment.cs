using FluentValidation;
using JxFinance.Common.Json;
using JxFinance.Common.OpenApi;
using JxFinance.Domain.NetWorth;
using JxFinance.Endpoints.NetWorth.Interfaces;
using JxFinance.Endpoints.NetWorth.Shared;

namespace JxFinance.Endpoints.NetWorth.UpdateDebtPayment;

public sealed record UpdateDebtPaymentRequest(
    Guid Id,
    Guid PaymentId,
    DebtPaymentKind Kind,
    [property: Money] decimal? Principal = null);

public sealed class UpdateDebtPaymentValidator : Validator<UpdateDebtPaymentRequest>
{
    public UpdateDebtPaymentValidator()
    {
        RuleFor(r => r.Kind).IsKnownEnum();
        RuleFor(r => r.Principal)
            .IsPositiveMoney()
            .WithMessage("Principal must be a positive decimal with at most 2 decimal places.");
    }
}

public sealed class UpdateDebtPaymentSummary : Summary<UpdateDebtPaymentEndpoint, UpdateDebtPaymentRequest>
{
    public UpdateDebtPaymentSummary()
    {
        Summary = "Change how a payment counts against a debt";
        Description = "Sets the kind of a linked payment and the principal typed from the bank statement. Leaving the "
            + "principal out goes back to the calculated split.";
        Params["id"] = "The debt id.";
        Params["paymentId"] = "The id of the link, from the payments list.";
        RequestParam(r => r.Kind, "regular (a month of interest first) or extra (all principal).");
        RequestParam(r => r.Principal, "Optional principal, a positive decimal string in the currency of the debt.");
        Responses[200] = "The debt with its new tracked balance.";
        Responses[400] = SummaryText.ValidationFailed;
        Responses[404] = "No such debt belongs to the signed-in user, or the payment is not linked to it.";
    }
}

public sealed class UpdateDebtPaymentEndpoint(IDebtService debtService)
    : Endpoint<UpdateDebtPaymentRequest, DebtResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Debts + "/{id}/payments/{paymentId}");
        Group<NetWorthGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateDebtPaymentRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await debtService.UpdateDebtPaymentAsync(req, ct), ct);
}
