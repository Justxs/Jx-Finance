using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Auth.Setup;

public sealed class RemoveDemoDataSummary : Summary<RemoveDemoDataEndpoint>
{
    public RemoveDemoDataSummary()
    {
        Summary = "Remove the demo data and start for real";
        Description = "Empties every ledger table, including anything entered since the demo data was loaded, gives the "
            + "administrator the starter categories again and clears demoData. Users, sign-in data, sessions, settings "
            + "and exchange rates stay. Allowed only while demoData is set and the administrator is the only user; "
            + "otherwise it answers 409 setup.demoNotRemovable.";
        Responses[204] = "The demo data is removed.";
        Responses[409] = "No demo data is loaded, or another user exists.";
    }
}

public sealed class RemoveDemoDataEndpoint(IDemoDataService demoData, ICurrentUser currentUser) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Delete(ApiRoutes.Setup + "/demo-data");
        Group<SetupGroup>();
        Roles(AppRoles.Admin);
        Description(d => d.ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await demoData.RemoveAsync(currentUser.Id, ct), ct);
}
