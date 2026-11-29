namespace JxFinance.Domain.Tags;

public readonly record struct TagId(Guid Value) : IStronglyTypedId<TagId>
{
    public static TagId From(Guid value) => new(value);

    public static TagId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
