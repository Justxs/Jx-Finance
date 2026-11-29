using FluentValidation;
using JxFinance.Common.Json;
using JxFinance.Common.OpenApi;
using JxFinance.Endpoints.Goals.Interfaces;
using JxFinance.Endpoints.Goals.Shared;

namespace JxFinance.Endpoints.Goals.UpdateGoalProgress;

public sealed record UpdateGoalProgressRequest(
    Guid Id,
    [property: Money] decimal? CurrentAmount,
    [property: Money] decimal? Delta);

public sealed class UpdateGoalProgressValidator : Validator<UpdateGoalProgressRequest>
{
    public UpdateGoalProgressValidator()
    {
        RuleFor(r => r.CurrentAmount)
            .IsNonNegativeMoney()
            .WithMessage("Current amount must be a non-negative decimal with at most 2 decimal places.");
        RuleFor(r => r.CurrentAmount)
            .IsPresent()
            .WithMessage("Send currentAmount to set the progress or delta to add to it.")
            .When(r => r.Delta is null);
        RuleFor(r => r.Delta)
            .IsMoney()
            .WithMessage("Delta must be a decimal with at most 2 decimal places.");
        RuleFor(r => r.Delta)
            .IsAbsent()
            .WithMessage("Send either currentAmount or delta, not both.")
            .When(r => r.CurrentAmount is not null);
    }
}

public sealed class UpdateGoalProgressSummary : Summary<UpdateGoalProgressEndpoint, UpdateGoalProgressRequest>
{
    public UpdateGoalProgressSummary()
    {
        Summary = "Update a manual goal's progress";
        Description = "Moves the saved amount of a manual goal without sending the rest of the goal, so a script or "
            + "an automation can record what it put aside. Send currentAmount to set the amount, or delta to add to "
            + "it (a negative delta takes money out); exactly one of the two. The result may exceed the target but "
            + "never fall below zero. A goal funded from an account follows that account and answers goal.notManual. "
            + "A read-and-write personal API token may call this.";
        ExampleRequest = new UpdateGoalProgressRequest(Guid.Empty, null, 50.00m);
        Params["id"] = "The goal id. Takes precedence over the id in the body.";
        RequestParam(r => r.CurrentAmount, "The new amount saved so far, zero or more. Leave empty when sending delta.");
        RequestParam(r => r.Delta, "An amount to add to the saved amount, negative to take some out. Leave empty when sending currentAmount.");
        Responses[200] = "The updated goal.";
        Responses[400] = SummaryText.ValidationFailed + " Also goal.notManual for a goal funded from an account, money.nonNegative when a delta would take the amount below zero, and money.invalid when it would take the amount past the largest storable amount.";
        Responses[404] = "No such goal is visible to the signed-in user.";
    }
}

public sealed class UpdateGoalProgressEndpoint(IGoalService goalService) : Endpoint<UpdateGoalProgressRequest, GoalResponse>
{
    public override void Configure()
    {
        Patch(ApiRoutes.Goals + "/{id}/progress");
        Group<GoalsGroup>();
        Metadata(TokenWritable.Yes);
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateGoalProgressRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await goalService.UpdateProgressAsync(req, ct), ct);
}
