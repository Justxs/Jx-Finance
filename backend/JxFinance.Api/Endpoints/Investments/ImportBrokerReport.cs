using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Shared;

namespace JxFinance.Endpoints.Investments.ImportBrokerReport;

public sealed class ImportBrokerReportRequest
{
    public IFormFile File { get; set; } = default!;

    public Guid AccountId { get; set; }

    public Guid? FundingAccountId { get; set; }
}

public sealed class ImportBrokerReportSummary : Summary<ImportBrokerReportEndpoint, ImportBrokerReportRequest>
{
    public ImportBrokerReportSummary()
    {
        Summary = "Import an Interactive Brokers Flex Query report";
        Description = "Reads the Trades, Cash Transactions, Corporate Actions and Open Positions sections of a Flex Query XML "
            + "report. Stock, ETF and fund trades become buys and sells; currency trades become in-account conversions; "
            + "dividends, withholding tax, interest and fees become cash entries; forward and reverse splits become split "
            + "entries with the ratio as new shares per old share; an issue change (IC) to another symbol becomes a "
            + "symbol change that carries the holding to the new security, and a merger (TC) a merger entry with the "
            + "cash proceeds and the shares received, both counted in corporateActions; a merger paid in shares and "
            + "cash takes its cost share from the value of the shares received and, without one, lists the received "
            + "security in costSharesMissing; a spin-off (SO) whose parent the description names by ISIN becomes a "
            + "spin-off entry with the new shares at no cost, also listed in costSharesMissing, because the report "
            + "carries no cost allocation; open positions update last prices. Deposits and "
            + "withdrawals become transfers when a funding account is given and are skipped otherwise. Every entry is "
            + "matched by its broker id, so importing overlapping periods never duplicates. The import is all or nothing. "
            + "Other corporate actions (stock dividends, rights issues, tender offers, delistings) are not booked: they are "
            + "counted in skipped and listed per type in skippedCorporateActions. When the report has an Open Positions "
            + "section, positionMismatches lists every security whose quantity replayed from the entries differs from "
            + "the quantity the broker reports, which is how an action that was not booked becomes visible; it is "
            + "null when the report has no Open Positions section.";
        RequestParam(r => r.AccountId, "The account that mirrors the broker account.");
        RequestParam(r => r.FundingAccountId, "Optional bank account that deposits come from and withdrawals go to.");
        Responses[200] = "Counts of what was imported, already present, and skipped, and the positions that do not reconcile.";
        Responses[400] = "The file is not a Flex Query XML report, an account is unknown, or an exchange rate is missing.";
        Responses[409] = "A security in the report kept colliding with one created at the same time. Nothing was imported; retry.";
    }
}

public sealed class ImportBrokerReportEndpoint(IBrokerImportService importService)
    : Endpoint<ImportBrokerReportRequest, BrokerImportResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Investments + "/import/interactive-brokers");
        Group<InvestmentsGroup>();
        AllowFileUploads();
        Description(d => d.ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(ImportBrokerReportRequest req, CancellationToken ct)
    {
        if (req.File is null || req.File.Length is <= 0 or > 20 * 1024 * 1024)
        {
            AddError(r => r.File, "Choose a non-empty Flex Query XML file no larger than 20 MB.", ErrorCodes.ImportInvalidFile);
            await Send.ErrorsAsync(cancellation: ct);
            return;
        }

        await using var stream = req.File.OpenReadStream();
        await Send.OkOrProblemAsync(await importService.ImportAsync(req.AccountId, req.FundingAccountId, stream, ct), ct);
    }
}
