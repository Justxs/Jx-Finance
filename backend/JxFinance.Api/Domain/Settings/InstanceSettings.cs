using JxFinance.Domain.Common;
using JxFinance.Domain.Email;
using JxFinance.Domain.Notifications;

namespace JxFinance.Domain.Settings;

public sealed class InstanceSettings
{
    public const int SingletonId = 1;
    public const int SmtpDefaultPort = 587;
    public const int ChannelErrorMaxLength = 500;

    public int Id { get; set; } = SingletonId;
    public string? InstanceName { get; set; }
    public FeatureFlags Features { get; set; } = FeatureFlags.Default;
    public Currency ReportingCurrency { get; set; } = Currency.Eur;
    public string EnabledCurrencyCodes { get; set; } = string.Empty;
    public bool ExchangeRateSyncEnabled { get; set; } = true;
    public string DefaultLanguage { get; set; } = AppLanguages.En;
    public string TimeZone { get; set; } = TimeZoneInfo.Utc.Id;
    public FirstDayOfWeek FirstDayOfWeek { get; set; } = FirstDayOfWeek.Monday;
    public Guid? DefaultAccountId { get; set; }
    public int DefaultPageSize { get; set; } = 20;
    public bool SmtpEnabled { get; set; }
    public string? SmtpHost { get; set; }
    public int SmtpPort { get; set; } = SmtpDefaultPort;
    public SmtpEncryption SmtpEncryption { get; set; } = SmtpEncryption.StartTls;
    public string? SmtpUserName { get; set; }
    public string SmtpProtectedPassword { get; set; } = string.Empty;
    public string? SmtpFromAddress { get; set; }
    public string? SmtpFromName { get; set; }
    public ChatChannelSettings Discord { get; set; } = new();
    public ChatChannelSettings Telegram { get; set; } = new();
    public long? TelegramChatId { get; set; }
    public bool SupportLinkEnabled { get; set; } = true;
    public bool PriceSyncEnabled { get; set; }
    public string EodhdProtectedKey { get; set; } = string.Empty;
    public DateTimeOffset? PriceSyncRunAt { get; set; }
    public DateOnly? PriceCallsDate { get; set; }
    public int PriceCallsUsed { get; set; }
    public bool SetupPending { get; set; }
    public bool DemoData { get; set; }

    public ChatChannelSettings Chat(ChatChannel channel) => channel switch
    {
        ChatChannel.Discord => Discord,
        ChatChannel.Telegram => Telegram,
        _ => throw new ArgumentOutOfRangeException(nameof(channel), channel, null),
    };
}
