namespace JxFinance.Domain.Trash;

public readonly record struct DeletionEntryId(Guid Value) : IStronglyTypedId<DeletionEntryId>
{
    public static DeletionEntryId From(Guid value) => new(value);

    public static DeletionEntryId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
