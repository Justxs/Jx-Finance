using System.ComponentModel.DataAnnotations;
using JxFinance.Domain.Settings;
using Microsoft.Extensions.Options;

namespace JxFinance.Infrastructure.Configuration;

public sealed class AppOptions
{
    public const string SectionName = "App";


    public string DefaultCulture { get; set; } = AppLanguages.En;

    public Currency ReportingCurrency { get; set; } = Currency.Eur;

    public ExchangeRateOptions ExchangeRates { get; set; } = new();

    public MarketPriceOptions MarketPrices { get; set; } = new();

    public string InteractiveBrokersFlexUrl { get; set; } =
        "https://ndcdyn.interactivebrokers.com/AccountManagement/FlexWebService/";

    [Range(typeof(long), "1", "9223372036854775807", ErrorMessage = "App:BackupMaxDecompressedBytes must be positive.")]
    public long BackupMaxDecompressedBytes { get; set; } = 1024L * 1024 * 1024;

    [Range(1, int.MaxValue, ErrorMessage = "App:BackupLockTimeoutSeconds must be positive.")]
    public int BackupLockTimeoutSeconds { get; set; } = 15;

    [Range(1, int.MaxValue, ErrorMessage = "App:RevalueBatchSize must be positive.")]
    public int RevalueBatchSize { get; set; } = 500;

    public int PdfExportMaxRows { get; set; } = 5000;

    public string SiteUrl { get; set; } = string.Empty;
}

[OptionsValidator]
public sealed partial class AppOptionsValidator : IValidateOptions<AppOptions>;

public sealed class ExchangeRateOptions
{
    public bool Enabled { get; set; } = true;

    public string BaseUrl { get; set; } = "https://api.frankfurter.dev/v1/";
}

public sealed class MarketPriceOptions
{
    public bool Enabled { get; set; }

    public string EodhdBaseUrl { get; set; } = "https://eodhd.com/";

    public string KrakenBaseUrl { get; set; } = "https://api.kraken.com/";

    public int EodhdDailyLimit { get; set; } = 20;
}
