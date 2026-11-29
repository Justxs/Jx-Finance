using JxFinance.Endpoints.Conversions.Interfaces;

namespace JxFinance.Endpoints.Conversions.DeleteConversion;

public sealed class DeleteConversionSummary : Summary<DeleteConversionEndpoint>
{
    public DeleteConversionSummary()
    {
        Summary = "Delete a currency conversion";
        Description = "Removes the conversion and the fee transaction it created, restoring both balances.";
        Responses[204] = "The conversion was deleted.";
        Responses[404] = "No conversion with that id is visible to you.";
    }
}

public sealed class DeleteConversionEndpoint(IConversionService conversionService) : DeleteEndpoint
{
    public override void Configure()
    {
        Delete(ApiRoutes.Conversions + "/{id}");
        Group<ConversionsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    protected override Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken ct) =>
        conversionService.DeleteAsync(id, ct);
}
