namespace JxFinance.Domain.Contacts;

public readonly record struct ContactSplitId(Guid Value) : IStronglyTypedId<ContactSplitId>
{
    public static ContactSplitId From(Guid value) => new(value);

    public static ContactSplitId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
