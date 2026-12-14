using JxFinance.Common.CategorizationRules;
using JxFinance.Common.References;
using JxFinance.Common.Trash;
using JxFinance.Domain.Accounts;
using JxFinance.Domain.Audit;
using JxFinance.Domain.CategorizationRules;
using JxFinance.Domain.Tags;
using JxFinance.Domain.Transactions;
using JxFinance.Endpoints.CategorizationRules.Interfaces;
using JxFinance.Endpoints.CategorizationRules.Shared;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.CategorizationRules.Services;

[RegisterService<ICategorizationRuleRunner>(LifeTime.Scoped)]
public sealed class CategorizationRuleRunner(
    AppDbContext db,
    IReferenceGuard references,
    IClock clock) : ICategorizationRuleRunner
{
    public async Task<Result<RunRulesResponse>> PreviewRunAsync(
        RunRulesRequest request,
        CancellationToken cancellationToken)
    {
        var matched = await MatchLedgerAsync(request, cancellationToken);

        return matched.Map(matches => Summarize(matches, request.Recategorize));
    }

    public async Task<Result<RunRulesResponse>> RunAsync(RunRulesRequest request, CancellationToken cancellationToken)
    {
        await using var dbTransaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var matched = await MatchLedgerAsync(request, cancellationToken);
        if (!matched.TryGetValue(out var matches))
        {
            return matched.Error;
        }

        var now = clock.UtcNow;
        var categorized = matches
            .Where(m => m.Rows.Count > 0 && m.Item.Rule.CategoryId is not null)
            .GroupBy(m => m.Item.Rule.CategoryId!.Value);
        foreach (var group in categorized)
        {
            var categoryId = group.Key;
            var ids = group.SelectMany(m => m.Rows).Select(row => row.Id).ToList();
            await db.Transactions
                .Where(t => ids.Contains(t.Id))
                .SetCategoryAsync(categoryId, now, cancellationToken);
        }

        await AddTagsAsync(matches, cancellationToken);

        var touched = matches.SelectMany(m => m.Rows).ToList();
        if (touched.Count > 0)
        {
            db.Audit.Summarise(
                AuditAction.Updated,
                AuditEntityKind.Transaction,
                TrashLabel.Counted("Categorization rules run", (touched.Count, "transaction", "transactions")),
                touched.Count,
                accounts: [.. touched.Select(row => row.AccountId).Distinct()]);
        }

        await db.SaveChangesAsync(cancellationToken);
        await dbTransaction.CommitAsync(cancellationToken);

        return Summarize(matches, request.Recategorize);
    }

    public async Task<IReadOnlyList<RuleSuggestion?>> SuggestAsync(
        AccountId? accountId,
        IReadOnlyList<RuleCandidate> candidates,
        CancellationToken cancellationToken)
    {
        var rules = await CategorizationRuleQueries.LoadAllAsync(db, cancellationToken);
        var applicable = rules.Where(r => r.Rule.AccountId is null || r.Rule.AccountId == accountId).ToList();
        if (applicable.Count == 0)
        {
            return [.. candidates.Select(_ => (RuleSuggestion?)null)];
        }

        var categoryTypes = await references.CategoryTypesAsync(applicable.Select(r => r.Rule.CategoryId), cancellationToken);

        return [.. candidates
            .Select(candidate =>
            {
                var entry = new LedgerEntry(default, accountId ?? default, candidate.Type, candidate.Amount, candidate.Description);
                return applicable.FirstOrDefault(item => RuleMatcher.Applies(item.Rule, categoryTypes, entry)) is { } item
                    ? new RuleSuggestion(item.Rule.Name, item.Rule.CategoryId?.Value, item.TagIds)
                    : null;
            })];
    }

    private async Task<Result<List<LedgerMatch>>> MatchLedgerAsync(
        RunRulesRequest request,
        CancellationToken cancellationToken)
    {
        if (request.AccountId is { } requested
            && await references.AccountExistsAsync(new AccountId(requested), cancellationToken) is { } accountError)
        {
            return accountError;
        }

        var rules = await CategorizationRuleQueries.LoadAllAsync(db, cancellationToken);
        var categoryTypes = await references.CategoryTypesAsync(rules.Select(r => r.Rule.CategoryId), cancellationToken);
        var candidates = await CandidatesAsync(request, cancellationToken);

        var byRule = candidates
            .Select(row => (Row: row, Rule: rules.FirstOrDefault(item => RuleMatcher.Applies(item.Rule, categoryTypes, row))))
            .Where(pair => pair.Rule is not null)
            .ToLookup(pair => pair.Rule!.Rule.Id, pair => pair.Row);

        return rules.Select(item => new LedgerMatch(item, [.. byRule[item.Rule.Id]])).ToList();
    }

    private async Task<List<LedgerEntry>> CandidatesAsync(RunRulesRequest request, CancellationToken cancellationToken)
    {
        var query = db.Transactions.AsNoTracking().Where(t => !t.IsSplit && t.Description != null);
        if (!request.Recategorize)
        {
            query = query.Where(t => t.CategoryId == null);
        }

        if (request.AccountId is { } chosen)
        {
            var chosenId = new AccountId(chosen);
            query = query.Where(t => t.AccountId == chosenId);
        }

        return await query
            .Select(t => new LedgerEntry(t.Id, t.AccountId, t.Type, t.Amount.Amount, t.Description))
            .ToListAsync(cancellationToken);
    }

    private async Task AddTagsAsync(IReadOnlyList<LedgerMatch> matches, CancellationToken cancellationToken)
    {
        var wanted = matches
            .SelectMany(match => match.Item.TagIds
                .Distinct()
                .SelectMany(tagId => match.Rows.Select(row => (row.Id, Tag: new TagId(tagId)))))
            .ToList();
        if (wanted.Count == 0)
        {
            return;
        }

        var transactionIds = wanted.Select(pair => pair.Id).Distinct().ToList();
        var tagIds = wanted.Select(pair => pair.Tag).Distinct().ToList();
        var existing = await db.TransactionTags
            .Where(t => transactionIds.Contains(t.TransactionId) && tagIds.Contains(t.TagId))
            .Select(t => new { t.TransactionId, t.TagId })
            .ToListAsync(cancellationToken);
        var present = existing.Select(t => (t.TransactionId, t.TagId)).ToHashSet();

        db.TransactionTags.AddRange(wanted
            .Where(pair => !present.Contains((pair.Id, pair.Tag)))
            .Select(pair => new TransactionTag { TransactionId = pair.Id, TagId = pair.Tag }));
    }

    private static RunRulesResponse Summarize(IReadOnlyList<LedgerMatch> matches, bool recategorize) => new(
        [.. matches.Select(m => new RunRulesRow(m.Item.Rule.Id.Value, m.Item.Rule.Name, m.Rows.Count))],
        matches.Sum(m => m.Rows.Count),
        recategorize);

    private sealed record LedgerMatch(CategorizationRuleWithTags Item, IReadOnlyList<LedgerEntry> Rows);
}
