using JxFinance.Domain.CategorizationRules;
using JxFinance.Endpoints.CategorizationRules.Shared;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.CategorizationRules.Services;

internal static class CategorizationRuleQueries
{
    public static async Task<IReadOnlyList<CategorizationRuleWithTags>> WithTagsAsync(
        AppDbContext db,
        List<CategorizationRule> rules,
        CancellationToken cancellationToken)
    {
        if (rules.Count == 0)
        {
            return [];
        }

        var ids = rules.Select(r => r.Id).ToList();
        var links = await db.CategorizationRuleTags
            .AsNoTracking()
            .Where(t => ids.Contains(t.RuleId))
            .ToListAsync(cancellationToken);
        var byRule = links
            .GroupBy(t => t.RuleId)
            .ToDictionary(group => group.Key, group => (IReadOnlyList<Guid>)[.. group.Select(t => t.TagId.Value)]);

        return [.. rules.Select(rule => new CategorizationRuleWithTags(rule, byRule.GetValueOrDefault(rule.Id, [])))];
    }

    public static async Task<IReadOnlyList<CategorizationRuleWithTags>> LoadAllAsync(AppDbContext db, CancellationToken cancellationToken)
    {
        var rules = await db.CategorizationRules.AsNoTracking().Ordered().ToListAsync(cancellationToken);

        return await WithTagsAsync(db, rules, cancellationToken);
    }
}
