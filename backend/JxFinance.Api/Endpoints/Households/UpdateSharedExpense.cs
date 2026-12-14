using System.Text.Json.Serialization;
using JxFinance.Domain.Households;
using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.UpdateSharedExpense;

public sealed record UpdateSharedExpenseRequest(
    Guid Id,
    Guid ExpenseId,
    [property: JsonRequired] SplitMethod Method,
    IReadOnlyList<ShareRequest> Shares,
    bool RefreshFromTransaction = false) : ISharedExpenseInput;

public sealed class UpdateSharedExpenseValidator : SharedExpenseInputValidator<UpdateSharedExpenseRequest>;

public sealed class UpdateSharedExpenseSummary : Summary<UpdateSharedExpenseEndpoint, UpdateSharedExpenseRequest>
{
    public UpdateSharedExpenseSummary()
    {
        Summary = "Change a split";
        Description = "Replaces the members and their amounts. Only the member who paid can change it. With "
            + "refreshFromTransaction the split first copies the transaction's current amount, date and "
            + "description, which is how a split follows a corrected transaction; otherwise it keeps its copy.";
        Params["id"] = HouseholdSummaryText.Id;
        Params["expenseId"] = "The split id.";
        RequestParam(r => r.RefreshFromTransaction, "Copy the transaction's current amount, date and description first.");
        Responses[200] = "The split as it is now.";
        Responses[400] = "Validation failed, a member is not in the household, nobody but you takes part, the exact "
            + "amounts do not add up, or the transaction is no longer visible.";
        Responses[403] = "Only the member who paid can change the split.";
        Responses[404] = "No such split in a household you are a member of.";
    }
}

public sealed class UpdateSharedExpenseEndpoint(ISharedExpenseService sharedExpenseService)
    : Endpoint<UpdateSharedExpenseRequest, SharedExpenseResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Households + "/{id}/shared-expenses/{expenseId}");
        Group<HouseholdsGroup>();
        Description(d => d.ProducesProblemDetails(403).ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateSharedExpenseRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await sharedExpenseService.UpdateSharedExpenseAsync(req, ct), ct);
}
