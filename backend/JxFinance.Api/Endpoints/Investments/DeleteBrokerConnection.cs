using JxFinance.Endpoints.Investments.Interfaces;

namespace JxFinance.Endpoints.Investments.DeleteBrokerConnection;

public sealed class DeleteBrokerConnectionSummary : Summary<DeleteBrokerConnectionEndpoint>
{
    public DeleteBrokerConnectionSummary()
    {
        Summary = "Remove an Interactive Brokers connection";
        Description = "Forgets the token and stops automatic sync. Imported entries stay.";
        Responses[204] = "Removed.";
        Responses[404] = "No connection on that account.";
    }
}

public sealed class DeleteBrokerConnectionEndpoint(IBrokerImportService importService) : DeleteEndpoint
{
    public override void Configure()
    {
        Delete(ApiRoutes.Investments + "/connections/{accountId}");
        Group<InvestmentsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    protected override string IdParameter => "accountId";

    protected override Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken ct) =>
        importService.DeleteConnectionAsync(id, ct);
}
