using JxFinance.Domain.Settings;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace JxFinance.Infrastructure.Data.Configurations;

public sealed class InstanceSettingsConfiguration : IEntityTypeConfiguration<InstanceSettings>
{
    public void Configure(EntityTypeBuilder<InstanceSettings> builder)
    {
        builder.Property(s => s.Id).ValueGeneratedNever();
        builder.ComplexProperty(s => s.Features, features =>
        {
            features.Property(f => f.CategorizationRules).HasDefaultValue(true);
            features.Property(f => f.UnusualAmounts).HasDefaultValue(true);
            features.Property(f => f.MonthClose).HasDefaultValue(true);
            features.Property(f => f.ReceiptReading).HasDefaultValue(true);
            features.Property(f => f.Attachments).HasDefaultValue(true);
            features.Property(f => f.PayeeNames).HasDefaultValue(true);
            features.Property(f => f.People).HasDefaultValue(true);
            features.Property(f => f.CashFlowForecast).HasDefaultValue(true);
        });
        builder.Property(s => s.InstanceName).HasMaxLength(40);
        builder.Property(s => s.EnabledCurrencyCodes).HasMaxLength(200);
        builder.Property(s => s.DefaultLanguage).HasMaxLength(5);
        builder.Property(s => s.TimeZone).HasMaxLength(64);
        builder.Property(s => s.FirstDayOfWeek).HasConversion<string>().HasMaxLength(10);
        builder.Property(s => s.SmtpHost).HasMaxLength(255);
        builder.Property(s => s.SmtpEncryption).HasConversion<string>().HasMaxLength(20);
        builder.Property(s => s.SmtpUserName).HasMaxLength(255);
        builder.Property(s => s.SmtpProtectedPassword).HasMaxLength(1000);
        builder.Property(s => s.SmtpFromAddress).HasMaxLength(320);
        builder.Property(s => s.SmtpFromName).HasMaxLength(100);
        builder.Property(s => s.SupportLinkEnabled).HasDefaultValue(true);
        builder.Property(s => s.EodhdProtectedKey).HasMaxLength(1000);
        MapChatChannel(builder.ComplexProperty(s => s.Discord), "Discord", "DiscordProtectedUrl");
        MapChatChannel(builder.ComplexProperty(s => s.Telegram), "Telegram", "TelegramProtectedToken");
        builder.Property(s => s.TelegramChatId).IsConcurrencyToken();
    }

    private static void MapChatChannel(ComplexPropertyBuilder<ChatChannelSettings> channel, string name, string secretColumn)
    {
        channel.Property(c => c.Enabled).HasColumnName($"{name}Enabled");
        channel.Property(c => c.ProtectedSecret).HasColumnName(secretColumn).HasMaxLength(1000).IsConcurrencyToken();
        channel.Property(c => c.LastDeliveredAt).HasColumnName($"{name}LastDeliveredAt");
        channel.Property(c => c.LastError).HasColumnName($"{name}LastError").HasMaxLength(InstanceSettings.ChannelErrorMaxLength);
        channel.Property(c => c.DisabledByProviderAt).HasColumnName($"{name}DisabledBy{name}At");
    }
}
