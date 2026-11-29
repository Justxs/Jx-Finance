using JxFinance.Common.Json;
using JxFinance.Domain.RecurringBills;
using JxFinance.Domain.Transactions;
using JxFinance.Endpoints.RecurringBills.Interfaces;
using JxFinance.Endpoints.RecurringBills.Shared;

namespace JxFinance.Endpoints.RecurringBills.CreateRecurringBill;

public sealed record CreateRecurringBillRequest(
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
    string? MatchKey = null,
    Guid? DebtId = null,
    Scope Scope = Scope.Personal,
    Guid? HouseholdId = null,
    int? SpreadMonths = null,
    SpreadDirection? SpreadDirection = null) : IRecurringBillInput;

public sealed class CreateRecurringBillValidator : RecurringBillInputValidator<CreateRecurringBillRequest>;

public sealed class CreateRecurringBillSummary : Summary<CreateRecurringBillEndpoint, CreateRecurringBillRequest>
{
    public CreateRecurringBillSummary()
    {
        Summary = "Create a recurring entry";
        Description = "Schedules a recurring expense, a recurring income or a recurring transfer. Nothing "
            + "is posted to the ledger on a schedule: the background job raises a reminder before the due "
            + "date, and a transaction or a transfer is only written once the occurrence is confirmed.";
        ExampleRequest = new CreateRecurringBillRequest(
            "Rent",
            RecurringBillShape.Expense,
            RecurringBillKind.Fixed,
            650.00m,
            null,
            null,
            null,
            RecurringBillCadence.Monthly,
            new DateOnly(2026, 10, 1),
            3);
        RequestParam(r => r.Shape, "Expense, Income, or Transfer. Decides what a confirmation writes.");
        RequestParam(r => r.Kind, "Fixed when the amount is always the same; Variable when it changes each time.");
        RequestParam(r => r.Amount, "Expected amount. Required for a Fixed entry, optional for a Variable one.");
        RequestParam(r => r.CategoryId, "Expense or income category matching the shape. A Transfer must leave it empty.");
        RequestParam(r => r.AccountId, "The account, or for a Transfer the account the money leaves. Required for a Transfer.");
        RequestParam(r => r.ToAccountId, "The account the money arrives in. Required for a Transfer, rejected otherwise.");
        RequestParam(r => r.Cadence, "Weekly, Monthly, Quarterly, or Yearly.");
        RequestParam(r => r.NextDueDate, "The next date the entry falls due, as YYYY-MM-DD.");
        RequestParam(r => r.RemindDaysBefore, "How many days ahead of the due date to raise a notification.");
        RequestParam(r => r.SpreadMonths, "Optional, from 2 to 36, expense and income only: each confirmation writes a transaction spread over this many months.");
        RequestParam(r => r.SpreadDirection, "Optional, with spreadMonths: forward (the default) or backward, the direction each written transaction is spread in.");
        Responses[201] = "The recurring entry was created. The Location header points at it.";
        Responses[400] = "Validation failed, the shape is missing a field it needs, or the account or category is not visible to you.";
    }
}

public sealed class CreateRecurringBillEndpoint(IRecurringBillService recurringBillService)
    : Endpoint<CreateRecurringBillRequest, RecurringBillResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.RecurringBills);
        Group<RecurringBillsGroup>();
        Description(d => d.ProducesCreated<RecurringBillResponse>());
    }

    public override async Task HandleAsync(CreateRecurringBillRequest req, CancellationToken ct) =>
        await Send.CreatedOrProblemAsync(await recurringBillService.CreateAsync(req, ct), bill => bill.Id, ct);
}
