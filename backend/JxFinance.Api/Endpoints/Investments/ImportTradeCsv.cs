using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Shared;

namespace JxFinance.Endpoints.Investments.ImportTradeCsv;

public sealed class ImportTradeCsvRequest
{
    public IFormFile File { get; set; } = default!;

    public Guid AccountId { get; set; }
}

public sealed class ImportTradeCsvSummary : Summary<ImportTradeCsvEndpoint, ImportTradeCsvRequest>
{
    public ImportTradeCsvSummary()
    {
        Summary = "Import trades from any broker as CSV";
        Description = "Reads a CSV with a header row: Date (YYYY-MM-DD), Type (buy, sell, dividend, withholdingTax, interest "
            + "or fee) and Currency are required; Symbol, Quantity and Price are required for a buy or sell and Amount for "
            + "the other types; Fee, Name, Isin, SecurityType (stock, etf or fund), Description and Id are optional. The "
            + "delimiter is detected, and a number may use a decimal point or a decimal comma. Buys and sells become trades "
            + "whose fee is part of the cost, the other types become cash entries, and a security is matched by ISIN or by "
            + "symbol and currency, or created. Every row is matched by its Id or, without one, by a hash of the row, so "
            + "importing the same file twice never duplicates. The import is all or nothing and refuses a sale of more than "
            + "was held. Rows that cannot be read are counted in skipped.";
        RequestParam(r => r.AccountId, "The account that holds the investments.");
        Responses[200] = "Counts of what was imported, already present, and skipped.";
        Responses[400] = "The file is not a trade CSV, the account is unknown, an exchange rate is missing, or a sale oversells a holding.";
        Responses[409] = "A security in the file kept colliding with one created at the same time. Nothing was imported; retry.";
    }
}

public sealed class ImportTradeCsvEndpoint(IBrokerImportService importService)
    : Endpoint<ImportTradeCsvRequest, BrokerImportResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Investments + "/import/trade-csv");
        Group<InvestmentsGroup>();
        AllowFileUploads();
        Description(d => d.ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(ImportTradeCsvRequest req, CancellationToken ct)
    {
        if (req.File is null || req.File.Length is <= 0 or > 5 * 1024 * 1024)
        {
            AddError(r => r.File, "Choose a non-empty trade CSV no larger than 5 MB.", ErrorCodes.ImportInvalidFile);
            await Send.ErrorsAsync(cancellation: ct);
            return;
        }

        await using var stream = req.File.OpenReadStream();
        await Send.OkOrProblemAsync(await importService.ImportTradeCsvAsync(req.AccountId, stream, ct), ct);
    }
}
