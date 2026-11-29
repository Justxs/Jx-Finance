using JxFinance.Domain.Imports;
using JxFinance.Endpoints.Imports.Interfaces;
using JxFinance.Endpoints.Imports.Shared;

namespace JxFinance.Endpoints.Imports.UpdateCsvMapping;

public sealed record UpdateCsvMappingRequest(
    Guid Id,
    string Name,
    CsvEncoding Encoding,
    string Delimiter,
    int SkipLines,
    CsvAmountStyle AmountStyle,
    string DateFormat,
    CsvDecimalSeparator DecimalSeparator,
    CsvColumnMap Columns,
    Currency? Currency = null,
    bool NoHeaderRow = false) : ICsvMappingInput;

public sealed class UpdateCsvMappingValidator : CsvMappingInputValidator<UpdateCsvMappingRequest>;

public sealed class UpdateCsvMappingSummary : Summary<UpdateCsvMappingEndpoint, UpdateCsvMappingRequest>
{
    public UpdateCsvMappingSummary()
    {
        Summary = "Update a CSV column mapping";
        Description = "Replaces every setting of a saved mapping, the column names included. Rows already imported keep "
            + "their references. Without a reference column a row's reference is a hash of its date, amount, currency, "
            + "description, payee and balance cells, so changing the description, payee or balance column makes rows "
            + "imported earlier look new.";
        ExampleRequest = new UpdateCsvMappingRequest(
            Guid.Empty,
            "SEB card",
            CsvEncoding.Windows1257,
            ";",
            2,
            CsvAmountStyle.SignedPositiveIsExpense,
            "dd.MM.yyyy",
            CsvDecimalSeparator.Comma,
            new CsvColumnMap { Date = "Data", Description = "Aprašymas", Amount = "Suma" });
        Params["id"] = "The mapping id. Takes precedence over the id in the body.";
        Responses[200] = "The updated mapping.";
        Responses[400] = "Validation failed, the amount style lacks its columns (import.mappingIncomplete), the date format is not one of the list (import.invalidDateFormat) or, without a header row, a column is not a position (text.invalidFormat).";
        Responses[404] = "No such mapping belongs to the signed-in user.";
    }
}

public sealed class UpdateCsvMappingEndpoint(ICsvMappingService mappingService)
    : Endpoint<UpdateCsvMappingRequest, CsvMappingResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.CsvMappings + "/{id}");
        Group<ImportsGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateCsvMappingRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await mappingService.UpdateAsync(req, ct), ct);
}
