namespace JxFinance.Domain.Imports;

public readonly record struct ImportInboxFileId(Guid Value) : IStronglyTypedId<ImportInboxFileId>
{
    public static ImportInboxFileId From(Guid value) => new(value);

    public static ImportInboxFileId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
