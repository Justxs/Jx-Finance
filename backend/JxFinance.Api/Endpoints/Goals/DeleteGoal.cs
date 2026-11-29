using JxFinance.Endpoints.Goals.Interfaces;

namespace JxFinance.Endpoints.Goals.DeleteGoal;

public sealed class DeleteGoalSummary : Summary<DeleteGoalEndpoint>
{
    public DeleteGoalSummary()
    {
        Summary = "Delete a savings goal";
        Description = "Removes the goal and its recorded progress. Nothing else in the ledger changes.";
        Params["id"] = "The goal id.";
        Responses[204] = "The goal is gone.";
        Responses[404] = "No such goal belongs to the signed-in user.";
    }
}

public sealed class DeleteGoalEndpoint(IGoalService goalService) : DeleteEndpoint
{
    public override void Configure()
    {
        Delete(ApiRoutes.Goals + "/{id}");
        Group<GoalsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    protected override Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken ct) =>
        goalService.DeleteAsync(id, ct);
}
