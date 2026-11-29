using JxFinance.Endpoints.NetWorth.Interfaces;

namespace JxFinance.Endpoints.NetWorth.UnlinkDebtPayment;

public sealed record UnlinkDebtPaymentRequest(Guid Id, Guid PaymentId);

public sealed class UnlinkDebtPaymentSummary : Summary<UnlinkDebtPaymentEndpoint, UnlinkDebtPaymentRequest>
{
    public UnlinkDebtPaymentSummary()
    {
        Summary = "Unlink a payment from a debt";
        Description = "Removes the link for good; it does not go to the trash. The transaction itself is not touched.";
        Params["id"] = "The debt id.";
        Params["paymentId"] = "The id of the link.";
        Responses[204] = "Unlinked.";
        Responses[404] = "No such debt belongs to the signed-in user, or the payment is not linked to it.";
    }
}

public sealed class UnlinkDebtPaymentEndpoint(IDebtService debtService) : Endpoint<UnlinkDebtPaymentRequest>
{
    public override void Configure()
    {
        Delete(ApiRoutes.Debts + "/{id}/payments/{paymentId}");
        Group<NetWorthGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UnlinkDebtPaymentRequest req, CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await debtService.UnlinkDebtPaymentAsync(req, ct), ct);
}
