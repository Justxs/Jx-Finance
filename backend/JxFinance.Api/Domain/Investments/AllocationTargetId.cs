namespace JxFinance.Domain.Investments;

public readonly record struct AllocationTargetId(Guid Value) : IStronglyTypedId<AllocationTargetId>
{
    public static AllocationTargetId From(Guid value) => new(value);

    public static AllocationTargetId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
