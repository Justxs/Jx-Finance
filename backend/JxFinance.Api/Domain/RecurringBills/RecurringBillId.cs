namespace JxFinance.Domain.RecurringBills;

public readonly record struct RecurringBillId(Guid Value) : IStronglyTypedId<RecurringBillId>
{
    public static RecurringBillId From(Guid value) => new(value);

    public static RecurringBillId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
