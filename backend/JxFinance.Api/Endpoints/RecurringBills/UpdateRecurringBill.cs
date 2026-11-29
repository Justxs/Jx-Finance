using JxFinance.Common.Json;
using JxFinance.Domain.RecurringBills;
using JxFinance.Domain.Transactions;
using JxFinance.Endpoints.RecurringBills.Interfaces;
using JxFinance.Endpoints.RecurringBills.Shared;

namespace JxFinance.Endpoints.RecurringBills.UpdateRecurringBill;

public sealed record UpdateRecurringBillRequest(
    Guid Id,
    string Name,
    RecurringBillShape Shape,
    RecurringBillKind Kind,
    [property: Money] decimal? Amount,
    Guid? CategoryId,
    Guid? AccountId,
    Guid? ToAccountId,
    RecurringBillCadence Cadence,
    DateOnly NextDueDate,
    int RemindDaysBefore,
    bool IsActive,
    string? MatchKey = null,
    Guid? DebtId = null,
    Scope Scope = Scope.Personal,
    Guid? HouseholdId = null,
    int? SpreadMonths = null,
    SpreadDirection? SpreadDirection = null) : IRecurringBillInput;

public sealed class UpdateRecurringBillValidator : RecurringBillInputValidator<UpdateRecurringBillRequest>;

public sealed class UpdateRecurringBillSummary : Summary<UpdateRecurringBillEndpoint, UpdateRecurringBillRequest>
{
    public UpdateRecurringBillSummary()
    {
        Summary = "Update a recurring entry";
        Description = "Changes the shape, the schedule, the expected amount, or the reminder lead time. "
            + "A shape change must bring the fields the new shape needs: a Transfer needs both accounts and "
            + "no category, an Expense or an Income needs no destination account. Setting isActive to false "
            + "stops reminders without losing the schedule or the rows already posted from it.";
        ExampleRequest = new UpdateRecurringBillRequest(
            Guid.Empty,
            "Rent",
            RecurringBillShape.Expense,
            RecurringBillKind.Fixed,
            675.00m,
            null,
            null,
            null,
            RecurringBillCadence.Monthly,
            new DateOnly(2026, 11, 1),
            3,
            true);
        RequestParam(r => r.SpreadMonths, "Optional, from 2 to 36, expense and income only: each confirmation writes a transaction spread over this many months.");
        RequestParam(r => r.SpreadDirection, "Optional, with spreadMonths: forward (the default) or backward, the direction each written transaction is spread in.");
        Params["id"] = "The recurring entry id. Takes precedence over the id in the body.";
        Responses[200] = "The updated recurring entry.";
        Responses[400] = "Validation failed, the shape is missing a field it needs, or the account or category is not visible to you.";
        Responses[404] = "No such recurring entry belongs to the signed-in user.";
    }
}

public sealed class UpdateRecurringBillEndpoint(IRecurringBillService recurringBillService)
    : Endpoint<UpdateRecurringBillRequest, RecurringBillResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.RecurringBills + "/{id}");
        Group<RecurringBillsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateRecurringBillRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await recurringBillService.UpdateAsync(req, ct), ct);
}
