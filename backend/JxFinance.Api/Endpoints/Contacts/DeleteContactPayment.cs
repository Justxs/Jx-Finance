using JxFinance.Endpoints.Contacts.Interfaces;

namespace JxFinance.Endpoints.Contacts.DeleteContactPayment;

public sealed class DeleteContactPaymentSummary : Summary<DeleteContactPaymentEndpoint>
{
    public DeleteContactPaymentSummary()
    {
        Summary = "Delete a payment with a person";
        Description = "Removes the payment from the person's balance. It is listed in your trash, from where "
            + "POST /api/trash/restore brings it back while the person still exists.";
        Params["id"] = "The payment id.";
        Responses[204] = "The payment is deleted.";
        Responses[404] = "You have no such payment.";
    }
}

public sealed class DeleteContactPaymentEndpoint(IContactPaymentService paymentService) : DeleteEndpoint
{
    public override void Configure()
    {
        Delete(ApiRoutes.Contacts + "/payments/{id}");
        Group<ContactsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    protected override Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken ct) => paymentService.DeletePaymentAsync(id, ct);
}
