using JxFinance.Endpoints.Dashboard.Interfaces;
using JxFinance.Endpoints.Dashboard.Shared;

namespace JxFinance.Endpoints.Dashboard.ResetDashboardLayout;

public sealed class ResetDashboardLayoutSummary : Summary<ResetDashboardLayoutEndpoint>
{
    public ResetDashboardLayoutSummary()
    {
        Summary = "Reset your dashboard layout";
        Description = "Forgets the saved layout of the signed-in user, so the dashboard shows every card in the default "
            + "order again. The layouts of other users are untouched. Safe to repeat.";
        Responses[200] = "The default layout.";
    }
}

public sealed class ResetDashboardLayoutEndpoint(IDashboardLayoutService layouts, ICurrentUser currentUser)
    : EndpointWithoutRequest<DashboardLayoutResponse>
{
    public override void Configure()
    {
        Delete(ApiRoutes.Users + "/me/dashboard-layout");
        Group<DashboardGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await layouts.ResetAsync(currentUser.Id, ct), ct);
}
