using FluentValidation;
using JxFinance.Domain.Imports;
using JxFinance.Endpoints.Imports.Interfaces;
using JxFinance.Endpoints.Imports.Shared;

namespace JxFinance.Endpoints.Imports.InspectCsv;

public sealed class InspectCsvRequest
{
    public IFormFile File { get; set; } = default!;

    public CsvEncoding? Encoding { get; set; }

    public string? Delimiter { get; set; }

    public int? SkipLines { get; set; }

    public bool? NoHeaderRow { get; set; }
}

public sealed record InspectCsvResponse(
    CsvEncoding Encoding,
    string Delimiter,
    int SkipLines,
    bool NoHeaderRow,
    IReadOnlyList<InspectCsvColumn> Columns,
    IReadOnlyList<IReadOnlyList<string>> Samples,
    IReadOnlyList<Guid> MatchingMappingIds);

public sealed record InspectCsvColumn(string Name, IReadOnlyList<string> DateFormats, CsvDecimalSeparator? DecimalSeparator);

public sealed class InspectCsvValidator : Validator<InspectCsvRequest>
{
    public InspectCsvValidator()
    {
        RuleFor(r => r.File)
            .Must(file => file is { Length: > 0 and <= CsvMappingRules.MaxFileBytes })
            .WithErrorCode(ErrorCodes.ImportInvalidFile)
            .WithMessage("Choose a non-empty CSV file of at most 5 MB.");
        RuleFor(r => r.Encoding).IsKnownEnum();
        RuleFor(r => r.Delimiter).IsCsvDelimiter();
        RuleFor(r => r.SkipLines).IsWithin(0, CsvImportMapping.MaxSkipLines);
    }
}

public sealed class InspectCsvSummary : Summary<InspectCsvEndpoint, InspectCsvRequest>
{
    public InspectCsvSummary()
    {
        Summary = "Inspect a CSV file for a column mapping";
        Description = "Reads a CSV export from any bank, card issuer or payment app and proposes how to read it: the text "
            + "encoding (a byte-order mark decides UTF-8 or UTF-16, otherwise windows1257 is proposed when the bytes are not "
            + "valid UTF-8), the delimiter (comma, semicolon, tab or pipe) and how many lines sit above the header row. It "
            + "returns the header names, up to ten sample rows of raw cells, and for each column the date formats that read "
            + "every sample and the decimal separator its numbers use. matchingMappingIds lists your saved mappings whose "
            + "every named column is in this header, so the client can offer one. Send encoding, delimiter or skipLines to "
            + "read the file again after the user corrected a proposal; noHeaderRow says whether the file was read without a header row. Nothing is written. Send the file as multipart/form-data.";
        Params["file"] = "The CSV file, at most 5 MB.";
        Params["encoding"] = "Optional. The encoding to read the file with when it has no byte-order mark: utf8, windows1257 or windows1252.";
        Params["delimiter"] = "Optional. The delimiter: a comma, semicolon, tab or pipe.";
        Params["skipLines"] = "Optional. How many non-empty lines sit above the header row, 0 to 20.";
        Params["noHeaderRow"] = "Optional. True reads the file as having no header row, so the columns are named 1, 2 and so on and the first line is a sample; false reads the first line as the header. Left out, it is proposed: true when the first line holds a date.";
        Responses[200] = "The proposals, the header, the sample rows and the saved mappings that fit.";
        Responses[400] = "No file, a file over 5 MB, a file with no header row and data (import.invalidFile), or an invalid option.";
    }
}

public sealed class InspectCsvEndpoint(IImportPreviewService importService) : Endpoint<InspectCsvRequest, InspectCsvResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Import + "/csv/inspect");
        Group<ImportsGroup>();
        AllowFileUploads();
    }

    public override async Task HandleAsync(InspectCsvRequest req, CancellationToken ct)
    {
        await using var stream = req.File.OpenReadStream();
        await Send.OkOrProblemAsync(await importService.InspectCsvAsync(stream, req.Encoding, req.Delimiter, req.SkipLines, req.NoHeaderRow, ct), ct);
    }
}
