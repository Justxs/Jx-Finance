namespace JxFinance.Domain.Imports;

public readonly record struct CsvImportMappingId(Guid Value) : IStronglyTypedId<CsvImportMappingId>
{
    public static CsvImportMappingId From(Guid value) => new(value);

    public static CsvImportMappingId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
