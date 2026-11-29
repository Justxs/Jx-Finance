using JxFinance.Endpoints.Budgets.Interfaces;

namespace JxFinance.Endpoints.Budgets.DeleteBudget;

public sealed class DeleteBudgetSummary : Summary<DeleteBudgetEndpoint>
{
    public DeleteBudgetSummary()
    {
        Summary = "Delete a budget";
        Description = "Removes the spending limit. Transactions in the category are untouched.";
        Params["id"] = "The budget id.";
        Responses[204] = "The budget is gone.";
        Responses[404] = "No such budget is visible to the signed-in user.";
    }
}

public sealed class DeleteBudgetEndpoint(IBudgetService budgetService) : DeleteEndpoint
{
    public override void Configure()
    {
        Delete(ApiRoutes.Budgets + "/{id}");
        Group<BudgetsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    protected override Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken ct) =>
        budgetService.DeleteAsync(id, ct);
}
