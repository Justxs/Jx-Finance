namespace JxFinance.Domain.NetWorth;

public readonly record struct DebtPaymentId(Guid Value) : IStronglyTypedId<DebtPaymentId>
{
    public static DebtPaymentId From(Guid value) => new(value);

    public static DebtPaymentId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
