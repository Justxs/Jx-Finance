using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.DeleteSharedExpense;

public sealed class DeleteSharedExpenseSummary : Summary<DeleteSharedExpenseEndpoint>
{
    public DeleteSharedExpenseSummary()
    {
        Summary = "Delete a split";
        Description = "Removes the split from the balances. Only the member who paid can delete it. The "
            + "transaction itself is not touched, and the split is listed in the payer's trash, from where "
            + "POST /api/trash/restore brings it back.";
        Params["id"] = HouseholdSummaryText.Id;
        Params["expenseId"] = "The split id.";
        Responses[204] = "The split is deleted.";
        Responses[403] = "Only the member who paid can delete the split.";
        Responses[404] = "No such split in a household you are a member of.";
    }
}

public sealed class DeleteSharedExpenseEndpoint(ISharedExpenseService sharedExpenseService) : DeleteEndpoint
{
    private const string HouseholdParameter = "id";

    protected override string IdParameter => "expenseId";

    public override void Configure()
    {
        Delete(ApiRoutes.Households + "/{id}/shared-expenses/{expenseId}");
        Group<HouseholdsGroup>();
        Description(d => d.ProducesProblemDetails(403).ProducesProblemDetails(404));
    }

    protected override Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken ct) =>
        sharedExpenseService.DeleteSharedExpenseAsync(Route<Guid>(HouseholdParameter), id, ct);
}
