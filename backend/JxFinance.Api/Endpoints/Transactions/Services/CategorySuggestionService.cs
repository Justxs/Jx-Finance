using FastEndpoints;
using JxFinance.Common.LearnedCategories;
using JxFinance.Common.References;
using JxFinance.Common.Settings;
using JxFinance.Domain.Accounts;
using JxFinance.Domain.Common;
using JxFinance.Domain.Settings;
using JxFinance.Endpoints.CategorizationRules.Interfaces;
using JxFinance.Endpoints.CategorizationRules.Shared;
using JxFinance.Endpoints.Transactions.GetUncategorizedSuggestions;
using JxFinance.Endpoints.Transactions.Interfaces;
using JxFinance.Endpoints.Transactions.Shared;
using JxFinance.Endpoints.Transactions.SuggestCategory;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Transactions.Services;

[RegisterService<ICategorySuggestionService>(LifeTime.Scoped)]
public sealed class CategorySuggestionService(
    AppDbContext db,
    ICategorizationRuleService rules,
    ILearnedCategoryService learned,
    ITransactionQueryService transactions,
    IReferenceGuard references,
    IInstanceSettingsStore settings) : ICategorySuggestionService
{
    public const int RecallDepth = 200;

    public async Task<Result<CategorySuggestionResponse>> SuggestAsync(
        SuggestCategoryRequest request,
        CancellationToken cancellationToken)
    {
        var accountId = new AccountId(request.AccountId);
        if (await references.AccountExistsAsync(accountId, cancellationToken) is { } accountError)
        {
            return accountError;
        }

        var suggestions = await SuggestManyAsync(
            [new CategoryCandidate(accountId, request.Type, request.Amount, request.Description)],
            cancellationToken);
        return suggestions[0] is { CategoryId: { } categoryId } found
            ? new CategorySuggestionResponse(categoryId, found.Source, RuleNameOf(found), found.Confidence)
            : CategorySuggestionResponse.None;
    }

    public async Task<IReadOnlyList<UncategorizedSuggestionResponse>> SuggestUncategorizedAsync(
        GetUncategorizedSuggestionsRequest request,
        CancellationToken cancellationToken)
    {
        var rows = await transactions.ListUncategorizedAsync(request, BulkRules.MaxTransactions, cancellationToken);
        var suggestions = await SuggestManyAsync(
            rows.Select(row => new CategoryCandidate(new AccountId(row.AccountId), row.Type, row.Amount, row.Description, row.Payee)).ToList(),
            cancellationToken);
        return rows
            .Zip(suggestions)
            .Where(pair => pair.Second is { CategoryId: not null, Source: not null })
            .Select(pair => new UncategorizedSuggestionResponse(
                pair.First,
                pair.Second.CategoryId!.Value,
                pair.Second.Source!.Value,
                RuleNameOf(pair.Second),
                pair.Second.Confidence))
            .ToList();
    }

    public async Task<IReadOnlyList<CategorySuggestion>> SuggestManyAsync(
        IReadOnlyList<CategoryCandidate> candidates,
        CancellationToken cancellationToken)
    {
        var found = await RuleSuggestionsAsync(candidates, cancellationToken);

        var open = Unfilled(found);
        var recalled = await RecallAsync(open.Select(index => candidates[index]).ToList(), cancellationToken);
        for (var position = 0; position < open.Count; position++)
        {
            if (recalled[position] is { } categoryId)
            {
                found[open[position]] = found[open[position]] with
                {
                    CategoryId = categoryId,
                    Source = CategorySuggestionSource.Recall,
                };
            }
        }

        open = Unfilled(found);
        var guesses = await learned.SuggestAsync(
            open.Select(index => candidates[index])
                .Select(c => new LearnedCandidate(c.AccountId, c.Type, c.Amount, c.Description, c.Payee))
                .ToList(),
            cancellationToken);
        for (var position = 0; position < open.Count; position++)
        {
            if (guesses[position] is { } guess)
            {
                found[open[position]] = found[open[position]] with
                {
                    CategoryId = guess.CategoryId.Value,
                    Source = CategorySuggestionSource.Learned,
                    Confidence = guess.Confidence,
                };
            }
        }

        return found;
    }

    private static string? RuleNameOf(CategorySuggestion suggestion) =>
        suggestion.Source == CategorySuggestionSource.Rule ? suggestion.RuleName : null;

    private static List<int> Unfilled(CategorySuggestion[] found) =>
        Enumerable.Range(0, found.Length).Where(index => found[index].CategoryId is null).ToList();

    private async Task<CategorySuggestion[]> RuleSuggestionsAsync(
        IReadOnlyList<CategoryCandidate> candidates,
        CancellationToken cancellationToken)
    {
        var found = candidates.Select(_ => CategorySuggestion.None).ToArray();
        if (!settings.Current.IsEnabled(Feature.CategorizationRules))
        {
            return found;
        }

        foreach (var account in candidates.Select((candidate, index) => (Candidate: candidate, Index: index)).GroupBy(entry => entry.Candidate.AccountId))
        {
            var entries = account.ToList();
            var suggestions = await rules.SuggestAsync(
                account.Key,
                entries.Select(entry => new RuleCandidate(entry.Candidate.Description, entry.Candidate.Amount, entry.Candidate.Type)).ToList(),
                cancellationToken);
            for (var position = 0; position < entries.Count; position++)
            {
                if (suggestions[position] is { } rule)
                {
                    found[entries[position].Index] = new CategorySuggestion(
                        rule.CategoryId,
                        rule.CategoryId is null ? null : CategorySuggestionSource.Rule,
                        rule.RuleName,
                        rule.TagIds,
                        null);
                }
            }
        }

        return found;
    }

    private async Task<Guid?[]> RecallAsync(List<CategoryCandidate> candidates, CancellationToken cancellationToken)
    {
        var found = new Guid?[candidates.Count];
        if (!candidates.Any(candidate => Normalize(candidate.Description).Length > 0))
        {
            return found;
        }

        var history = await db.Transactions
            .AsNoTracking()
            .OrderByDescending(t => t.Date)
            .ThenByDescending(t => t.CreatedAt)
            .Take(RecallDepth)
            .Where(t => t.CategoryId != null && t.Description != null)
            .Select(t => new { t.Description, t.Type, CategoryId = t.CategoryId!.Value })
            .ToListAsync(cancellationToken);
        var categoryIds = history.Select(t => t.CategoryId).Distinct().ToList();
        var categoryTypes = await db.Categories
            .AsNoTracking()
            .Where(c => categoryIds.Contains(c.Id))
            .ToDictionaryAsync(c => c.Id, c => c.Type, cancellationToken);
        var latest = history
            .Where(t => categoryTypes.TryGetValue(t.CategoryId, out var type) && type == t.Type)
            .GroupBy(t => (Description: Normalize(t.Description), t.Type))
            .ToDictionary(group => group.Key, group => group.First().CategoryId.Value);

        for (var index = 0; index < candidates.Count; index++)
        {
            var key = (Normalize(candidates[index].Description), candidates[index].Type);
            if (key.Item1.Length > 0 && latest.TryGetValue(key, out var categoryId))
            {
                found[index] = categoryId;
            }
        }

        return found;
    }

    private static string Normalize(string? text) => text?.Trim().ToLowerInvariant() ?? string.Empty;
}
