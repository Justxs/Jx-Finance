using System.Net.Mime;
using JxFinance.Endpoints.Transactions.GetTransactions;
using JxFinance.Endpoints.Transactions.Interfaces;
using JxFinance.Endpoints.Transactions.Shared;

namespace JxFinance.Endpoints.Transactions.ExportTransactions;

public sealed class ExportTransactionsSummary : Summary<ExportTransactionsEndpoint, GetTransactionsRequest>
{
    public ExportTransactionsSummary()
    {
        Summary = "Export transactions as CSV";
        Description = "Returns the filtered ledger as a UTF-8 CSV attachment named jx-finance-transactions-<from>-to-<to>.csv (or with only the dates given, or none), "
            + "with account and category names resolved. It takes the same filters as the list endpoint "
            + "but ignores paging: every matching row is included. Rows are streamed from the database "
            + "into the response, so the size of the ledger does not matter.";
        this.DescribeTransactionFilter(TransactionFilterSummary.Category);
        Responses[200] = "The CSV document as an attachment.";
    }
}

public sealed class ExportTransactionsEndpoint(
    ITransactionQueryService transactionService) : Endpoint<GetTransactionsRequest>
{
    public override void Configure()
    {
        Get(ApiRoutes.Transactions + "/export");
        Group<TransactionsGroup>();
        Metadata(QueryHouseholdScope.Instance);
        Description(d => d.ProducesFile(MediaTypeNames.Text.Csv));
    }

    public override async Task HandleAsync(GetTransactionsRequest req, CancellationToken ct)
    {
        var names = await transactionService.ExportNamesAsync(ct);

        await using var writer = HttpContext.StartCsv(ExportFileName.Transactions(req.DateFrom, req.DateTo, "csv"));
        await writer.WriteLineAsync(TransactionCsvWriter.Header.AsMemory(), ct);
        await foreach (var transaction in transactionService.StreamExportAsync(req, ct))
        {
            await writer.WriteLineAsync(TransactionCsvWriter.Row(transaction, names).AsMemory(), ct);
        }

        await writer.FlushAsync(ct);
    }
}
