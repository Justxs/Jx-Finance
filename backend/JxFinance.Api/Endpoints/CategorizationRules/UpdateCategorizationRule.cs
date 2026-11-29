using JxFinance.Common.Json;
using JxFinance.Domain.CategorizationRules;
using JxFinance.Endpoints.CategorizationRules.Interfaces;
using JxFinance.Endpoints.CategorizationRules.Shared;

namespace JxFinance.Endpoints.CategorizationRules.UpdateCategorizationRule;

public sealed record UpdateCategorizationRuleRequest(
    Guid Id,
    string Name,
    DescriptionMatch Match,
    string Pattern,
    IReadOnlyList<Guid> TagIds,
    Guid? AccountId = null,
    [property: Money] decimal? MinAmount = null,
    [property: Money] decimal? MaxAmount = null,
    Guid? CategoryId = null) : ICategorizationRuleInput;

public sealed class UpdateCategorizationRuleValidator
    : CategorizationRuleInputValidator<UpdateCategorizationRuleRequest>;

public sealed class UpdateCategorizationRuleSummary
    : Summary<UpdateCategorizationRuleEndpoint, UpdateCategorizationRuleRequest>
{
    public UpdateCategorizationRuleSummary()
    {
        Summary = "Update a categorization rule";
        Description = "Replaces the condition, the narrowing and the action of a rule. The tag list is "
            + "replaced whole, so an empty list clears the tags the rule would add. The position is not "
            + "part of this body; reorder with the move operation. Transactions the rule already filled "
            + "keep what they got: a rule is applied when it runs, never afterwards.";
        ExampleRequest = new UpdateCategorizationRuleRequest(
            Guid.Empty,
            "Groceries",
            DescriptionMatch.Contains,
            "MAXIMA",
            [],
            CategoryId: Guid.Empty);
        Params["id"] = "The rule id. Takes precedence over the id in the body.";
        Responses[200] = "The updated rule.";
        Responses[400] = "Validation failed, the rule sets neither a category nor a tag, or a referenced account, category or tag is not visible to you.";
        Responses[404] = "No such rule belongs to the signed-in user.";
    }
}

public sealed class UpdateCategorizationRuleEndpoint(ICategorizationRuleService ruleService)
    : Endpoint<UpdateCategorizationRuleRequest, CategorizationRuleResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.CategorizationRules + "/{id}");
        Group<CategorizationRulesGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateCategorizationRuleRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await ruleService.UpdateAsync(req, ct), ct);
}
