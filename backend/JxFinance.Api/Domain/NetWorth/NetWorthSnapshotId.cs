namespace JxFinance.Domain.NetWorth;

public readonly record struct NetWorthSnapshotId(Guid Value) : IStronglyTypedId<NetWorthSnapshotId>
{
    public static NetWorthSnapshotId From(Guid value) => new(value);

    public static NetWorthSnapshotId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
