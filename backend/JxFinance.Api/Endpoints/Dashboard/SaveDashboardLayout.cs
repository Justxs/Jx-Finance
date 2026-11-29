using System.Linq.Expressions;
using FluentValidation;
using JxFinance.Domain.Dashboard;
using JxFinance.Endpoints.Dashboard.Interfaces;
using JxFinance.Endpoints.Dashboard.Shared;

namespace JxFinance.Endpoints.Dashboard.SaveDashboardLayout;

public sealed record SaveDashboardLayoutRequest(IReadOnlyList<string> Order, IReadOnlyList<string> Hidden);

public sealed class SaveDashboardLayoutValidator : Validator<SaveDashboardLayoutRequest>
{
    public SaveDashboardLayoutValidator()
    {
        CardList(r => r.Order);
        CardList(r => r.Hidden);
    }

    private void CardList(Expression<Func<SaveDashboardLayoutRequest, IEnumerable<string>>> cards)
    {
        RuleFor(cards).IsPresent();
        RuleForEach(cards)
            .Must(id => DashboardLayout.TryParse(id, out _))
            .WithErrorCode(ErrorCodes.DashboardCardUnknown)
            .WithMessage("'{PropertyValue}' is not a dashboard card.");
        RuleFor(cards)
            .Must(ids => ids is null || ids.Distinct(StringComparer.Ordinal).Count() == ids.Count())
            .WithErrorCode(ErrorCodes.DashboardCardDuplicate)
            .WithMessage("A dashboard card may appear only once.");
    }
}

public sealed class SaveDashboardLayoutSummary : Summary<SaveDashboardLayoutEndpoint, SaveDashboardLayoutRequest>
{
    public SaveDashboardLayoutSummary()
    {
        Summary = "Save your dashboard layout";
        Description = "Stores the order of the dashboard cards and which of them are hidden, for the signed-in user only; "
            + "household members each keep their own. Cards left out of the order are placed after the listed ones in "
            + "their default order. A card whose feature switch is off keeps its place and comes back there when the "
            + "feature is switched on again.";
        ExampleRequest = new SaveDashboardLayoutRequest(["accounts", "summary", "monthlyTrend"], ["netWorth"]);
        RequestParam(
            r => r.Order,
            "Card ids from first to last: summary, monthlyTrend, spendingByCategory, spendingPace, budgets, netWorth, "
                + "accounts, recentTransactions, upcomingBills. Each at most once.");
        RequestParam(r => r.Hidden, "Card ids the dashboard neither shows nor loads. Each at most once.");
        Responses[200] = "The saved layout with every card in its resolved position.";
        Responses[400] = "Validation failed: dashboard.cardUnknown or dashboard.cardDuplicate.";
    }
}

public sealed class SaveDashboardLayoutEndpoint(IDashboardLayoutService layouts, ICurrentUser currentUser)
    : Endpoint<SaveDashboardLayoutRequest, DashboardLayoutResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Users + "/me/dashboard-layout");
        Group<DashboardGroup>();
    }

    public override async Task HandleAsync(SaveDashboardLayoutRequest req, CancellationToken ct) =>
        await Send.OkAsync(await layouts.SaveAsync(currentUser.Id, req, ct), ct);
}
