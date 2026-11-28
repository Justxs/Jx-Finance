using JxFinance.Domain.Common;
using JxFinance.Domain.Notifications;
using JxFinance.Domain.Settings;

namespace JxFinance.Common.Settings;

public sealed record InstanceSettingsSnapshot(
    string? InstanceName,
    FeatureFlags Features,
    Currency ReportingCurrency,
    IReadOnlyList<Currency> EnabledCurrencies,
    bool ExchangeRateSyncEnabled,
    string DefaultLanguage,
    string TimeZoneId,
    TimeZoneInfo TimeZone,
    FirstDayOfWeek FirstDayOfWeek,
    Guid? DefaultAccountId,
    int DefaultPageSize,
    SmtpSettingsSnapshot Smtp,
    bool DiscordEnabled,
    bool TelegramEnabled,
    bool SupportLinkEnabled,
    bool PriceSyncEnabled,
    bool SetupPending,
    bool DemoData)
{
    public bool IsEnabled(Feature feature) => Features.IsEnabled(feature);

    public bool IsChatEnabled(ChatChannel channel) => channel == ChatChannel.Discord ? DiscordEnabled : TelegramEnabled;

    public IReadOnlyList<Currency> UsableCurrencies { get; } =
        Features.MultiCurrency
            ? [ReportingCurrency, .. EnabledCurrencies.Where(c => c != ReportingCurrency)]
            : [ReportingCurrency];

    public static InstanceSettingsSnapshot From(InstanceSettings settings)
    {
        var currencies = settings.EnabledCurrencyCodes
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(code => CurrencyCode.TryParse(code, out var currency) ? currency : (Currency?)null)
            .OfType<Currency>()
            .Distinct()
            .ToList();

        return new InstanceSettingsSnapshot(
            string.IsNullOrWhiteSpace(settings.InstanceName) ? null : settings.InstanceName,
            settings.Features,
            settings.ReportingCurrency,
            currencies.Count == 0 ? Enum.GetValues<Currency>() : currencies,
            settings.ExchangeRateSyncEnabled,
            settings.DefaultLanguage,
            settings.TimeZone,
            ResolveTimeZone(settings.TimeZone),
            settings.FirstDayOfWeek,
            settings.DefaultAccountId,
            settings.DefaultPageSize,
            SmtpSettingsSnapshot.From(settings),
            settings.Discord is { Enabled: true, HasSecret: true },
            settings is { Telegram: { Enabled: true, HasSecret: true }, TelegramChatId: not null },
            settings.SupportLinkEnabled,
            settings.PriceSyncEnabled,
            settings.SetupPending,
            settings.DemoData);
    }

    public static bool IsValidTimeZone(string? id)
    {
        if (string.IsNullOrWhiteSpace(id))
        {
            return false;
        }

        return TimeZoneInfo.TryFindSystemTimeZoneById(id, out _);
    }

    private static TimeZoneInfo ResolveTimeZone(string id) =>
        TimeZoneInfo.TryFindSystemTimeZoneById(id, out var zone) ? zone : TimeZoneInfo.Utc;
}
