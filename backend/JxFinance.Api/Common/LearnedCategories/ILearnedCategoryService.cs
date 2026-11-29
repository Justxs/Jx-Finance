using JxFinance.Domain.Accounts;

namespace JxFinance.Common.LearnedCategories;

public sealed record LearnedCandidate(AccountId AccountId, FlowType Type, decimal Amount, string? Description, string? Payee = null);

public interface ILearnedCategoryService
{
    Task<IReadOnlyList<LearnedGuess?>> SuggestAsync(
        IReadOnlyList<LearnedCandidate> candidates,
        CancellationToken cancellationToken);
}
