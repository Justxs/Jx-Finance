using System.Globalization;
using CsCheck;
using JxFinance.Common;
using JxFinance.Common.Formats;
using JxFinance.Endpoints.Imports.Parsing;

namespace JxFinance.Tests.Unit;

public sealed class CsvRoundTripTests
{
    private static readonly NumberFormatInfo CommaDecimals = new() { NumberDecimalSeparator = ",", NumberGroupSeparator = "." };

    private static readonly Gen<string> Cell = Gen.String[Gen.Char["ab ,;\"\n\r\t=+-@1."], 0, 6];

    [Fact]
    public void A_row_the_export_writes_is_read_back_cell_for_cell_by_the_import() =>
        Cell.Array[1, 5].Where(cells => cells.Any(cell => cell.Trim().Length > 0)).Sample(cells =>
        {
            using var reader = new StringReader(CsvCell.Row([.. cells.Select(CsvCell.Value)]) + "\n");
            Assert.Equal(cells, Assert.Single(CsvText.Records(reader, ",")));
        });

    [Fact]
    public void An_amount_with_grouped_thousands_parses_back_whichever_separator_marks_the_decimals() =>
        Gen.Long[-100_000_000_000L, 100_000_000_000L].Select(cents => cents / 100m).Sample(amount =>
        {
            Assert.Equal(amount, CsvNumber.Parse(amount.ToString("#,##0.00", CultureInfo.InvariantCulture)));
            Assert.Equal(amount, CsvNumber.Parse(amount.ToString("#,##0.00", CommaDecimals)));
        });
}
