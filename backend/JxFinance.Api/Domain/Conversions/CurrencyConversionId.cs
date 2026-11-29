namespace JxFinance.Domain.Conversions;

public readonly record struct CurrencyConversionId(Guid Value) : IStronglyTypedId<CurrencyConversionId>
{
    public static CurrencyConversionId From(Guid value) => new(value);

    public static CurrencyConversionId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
