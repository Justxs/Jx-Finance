namespace JxFinance.Domain.CategorizationRules;

public readonly record struct SuggestedRuleDismissalId(Guid Value) : IStronglyTypedId<SuggestedRuleDismissalId>
{
    public static SuggestedRuleDismissalId From(Guid value) => new(value);

    public static SuggestedRuleDismissalId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
