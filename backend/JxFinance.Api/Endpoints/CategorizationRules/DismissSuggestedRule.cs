using JxFinance.Common.Subscriptions;
using JxFinance.Endpoints.CategorizationRules.Interfaces;

namespace JxFinance.Endpoints.CategorizationRules.DismissSuggestedRule;

public sealed record DismissSuggestedRuleRequest(string Key, Guid CategoryId);

public sealed class DismissSuggestedRuleValidator : Validator<DismissSuggestedRuleRequest>
{
    public DismissSuggestedRuleValidator()
    {
        RuleFor(r => r.Key).IsRequired().HasMaxLength(SubscriptionDescription.MaxLength);
        RuleFor(r => r.CategoryId).IsRequired();
    }
}

public sealed class DismissSuggestedRuleSummary : Summary<DismissSuggestedRuleEndpoint>
{
    public DismissSuggestedRuleSummary()
    {
        Summary = "Dismiss a suggested categorization rule";
        Description = "Stops offering one suggested rule to the signed-in user, on every device. The dismissal "
            + "is stored against the normalized description key and the category, not against the "
            + "transactions behind it, so later rows of the same payee do not bring the suggestion back. "
            + "Dismissing the same pair twice changes nothing, except that two dismissals at the same moment "
            + "answer the later one with 409. It is not a deletion and has no trash entry.";
        Responses[204] = "The suggestion will not be offered to you again.";
        Responses[400] = "Validation failed, or the category is not visible to you.";
        Responses[409] = "The same suggestion was dismissed from another window at the same moment (conflict.duplicate).";
    }
}

public sealed class DismissSuggestedRuleEndpoint(ISuggestedRuleService suggestions)
    : Endpoint<DismissSuggestedRuleRequest>
{
    public override void Configure()
    {
        Post(ApiRoutes.CategorizationRules + "/suggested/dismiss");
        Group<CategorizationRulesGroup>();
        Description(d => d.ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(DismissSuggestedRuleRequest req, CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await suggestions.DismissAsync(req, ct), ct);
}
