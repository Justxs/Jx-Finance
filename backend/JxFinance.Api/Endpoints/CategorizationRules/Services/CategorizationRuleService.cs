using JxFinance.Common.References;
using JxFinance.Common.Trash;
using JxFinance.Domain.Accounts;
using JxFinance.Domain.Categories;
using JxFinance.Domain.CategorizationRules;
using JxFinance.Domain.Trash;
using JxFinance.Endpoints.CategorizationRules.CreateCategorizationRule;
using JxFinance.Endpoints.CategorizationRules.Interfaces;
using JxFinance.Endpoints.CategorizationRules.Mappers;
using JxFinance.Endpoints.CategorizationRules.Shared;
using JxFinance.Endpoints.CategorizationRules.UpdateCategorizationRule;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.CategorizationRules.Services;

[RegisterService<ICategorizationRuleService>(LifeTime.Scoped)]
public sealed class CategorizationRuleService(
    AppDbContext db,
    IReferenceGuard references,
    IDeletionRecorder deletions) : ICategorizationRuleService
{
    private static readonly DomainError NotFound = EntityLookup.NotFound("Rule not found.");

    public async Task<IReadOnlyList<CategorizationRuleResponse>> GetAllAsync(CancellationToken cancellationToken)
    {
        var rules = await CategorizationRuleQueries.LoadAllAsync(db, cancellationToken);
        return [.. rules.Select(r => r.ToResponse())];
    }

    public async Task<Result<CategorizationRuleResponse>> CreateAsync(
        CreateCategorizationRuleRequest request,
        CancellationToken cancellationToken)
    {
        var error = await ValidateAsync(request, cancellationToken);
        if (error is not null)
        {
            return error;
        }

        var used = await db.CategorizationRules.CountAsync(cancellationToken);
        if (used >= RuleLimits.MaxRulesPerUser)
        {
            return new DomainError(
                ErrorCodes.CollectionInvalidSize,
                $"You already have {RuleLimits.MaxRulesPerUser} rules.");
        }

        var rule = request.ToEntity();
        rule.Position = used;
        db.CategorizationRules.Add(rule);
        db.CategorizationRuleTags.AddRange(request.TagIds.ToRuleTags(rule.Id));
        await db.SaveChangesAsync(cancellationToken);

        return new CategorizationRuleWithTags(rule, Distinct(request.TagIds)).ToResponse();
    }

    public async Task<Result<CategorizationRuleResponse>> UpdateAsync(
        UpdateCategorizationRuleRequest request,
        CancellationToken cancellationToken)
    {
        var ruleId = new CategorizationRuleId(request.Id);
        if (await db.CategorizationRules.FirstOrDefaultAsync(r => r.Id == ruleId, cancellationToken) is not { } rule)
        {
            return NotFound;
        }

        var error = await ValidateAsync(request, cancellationToken);
        if (error is not null)
        {
            return error;
        }

        request.ApplyTo(rule);

        await using var dbTransaction = await db.Database.BeginTransactionAsync(cancellationToken);

        await db.CategorizationRuleTags.Where(t => t.RuleId == ruleId).ExecuteDeleteAsync(cancellationToken);
        db.CategorizationRuleTags.AddRange(request.TagIds.ToRuleTags(ruleId));
        await db.SaveChangesAsync(cancellationToken);

        await dbTransaction.CommitAsync(cancellationToken);

        return new CategorizationRuleWithTags(rule, Distinct(request.TagIds)).ToResponse();
    }

    public async Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        var ruleId = new CategorizationRuleId(id);

        await using var dbTransaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var rules = await db.CategorizationRules.Ordered().ToListAsync(cancellationToken);
        var rule = rules.Find(r => r.Id == ruleId);
        if (rule is null)
        {
            return NotFound;
        }

        var tagIds = await db.CategorizationRuleTags
            .Where(t => t.RuleId == ruleId)
            .Select(t => t.TagId)
            .ToListAsync(cancellationToken);
        var entry = deletions.Record(
            TrashKind.CategorizationRule,
            id,
            TrashLabel.Counted(rule.Name, (tagIds.Count, "tag", "tags")));
        entry.Remember(DeletionChangeKind.RuleTag, tagIds.Select(t => t.Value));

        await db.CategorizationRuleTags.Where(t => t.RuleId == ruleId).ExecuteDeleteAsync(cancellationToken);
        db.CategorizationRules.Remove(rule);
        rules.Remove(rule);
        rules.Renumber();
        await db.SaveChangesAsync(cancellationToken);

        await dbTransaction.CommitAsync(cancellationToken);

        return id;
    }

    public async Task<Result<IReadOnlyList<CategorizationRuleResponse>>> MoveAsync(
        Guid id,
        MoveDirection direction,
        CancellationToken cancellationToken)
    {
        var ruleId = new CategorizationRuleId(id);
        var rules = await db.CategorizationRules.Ordered().ToListAsync(cancellationToken);

        var index = rules.FindIndex(r => r.Id == ruleId);
        if (index < 0)
        {
            return NotFound;
        }

        var target = direction == MoveDirection.Up ? index - 1 : index + 1;
        if (target >= 0 && target < rules.Count)
        {
            (rules[index], rules[target]) = (rules[target], rules[index]);
        }

        rules.Renumber();
        await db.SaveChangesAsync(cancellationToken);

        var moved = await CategorizationRuleQueries.WithTagsAsync(db, rules, cancellationToken);
        return Result<IReadOnlyList<CategorizationRuleResponse>>.Success([.. moved.Select(r => r.ToResponse())]);
    }

    private static List<Guid> Distinct(IReadOnlyList<Guid> tagIds) => [.. tagIds.Distinct()];

    private async Task<DomainError?> ValidateAsync(
        ICategorizationRuleInput input,
        CancellationToken cancellationToken)
    {
        if (input.AccountId is { } accountId
            && await references.AccountExistsAsync(new AccountId(accountId), cancellationToken) is { } accountError)
        {
            return accountError;
        }

        if (input.CategoryId is { } categoryId
            && await references.CategoryExistsAsync(new CategoryId(categoryId), cancellationToken) is { } categoryError)
        {
            return categoryError;
        }

        return await references.TagsExistAsync(input.TagIds, cancellationToken);
    }
}
