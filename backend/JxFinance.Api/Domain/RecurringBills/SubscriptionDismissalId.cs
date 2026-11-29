namespace JxFinance.Domain.RecurringBills;

public readonly record struct SubscriptionDismissalId(Guid Value) : IStronglyTypedId<SubscriptionDismissalId>
{
    public static SubscriptionDismissalId From(Guid value) => new(value);

    public static SubscriptionDismissalId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
