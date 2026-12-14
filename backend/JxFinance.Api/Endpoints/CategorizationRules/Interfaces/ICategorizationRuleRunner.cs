using JxFinance.Domain.Accounts;
using JxFinance.Endpoints.CategorizationRules.Shared;

namespace JxFinance.Endpoints.CategorizationRules.Interfaces;

public interface ICategorizationRuleRunner
{
    Task<Result<RunRulesResponse>> PreviewRunAsync(RunRulesRequest request, CancellationToken cancellationToken);

    Task<Result<RunRulesResponse>> RunAsync(RunRulesRequest request, CancellationToken cancellationToken);

    Task<IReadOnlyList<RuleSuggestion?>> SuggestAsync(
        AccountId? accountId,
        IReadOnlyList<RuleCandidate> candidates,
        CancellationToken cancellationToken);
}
