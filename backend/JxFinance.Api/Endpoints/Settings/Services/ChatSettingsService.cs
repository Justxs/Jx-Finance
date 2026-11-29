using JxFinance.Common.Discord;
using JxFinance.Common.Email;
using JxFinance.Common.Notifications;
using JxFinance.Common.Settings;
using JxFinance.Common.Telegram;
using JxFinance.Domain.Settings;
using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Endpoints.Settings.Shared;
using JxFinance.Endpoints.Settings.UpdateDiscordSettings;
using JxFinance.Endpoints.Settings.UpdateTelegramSettings;
using JxFinance.Infrastructure.Data;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Settings.Services;

[RegisterService<IChatSettingsService>(LifeTime.Scoped)]
public sealed class ChatSettingsService(
    AppDbContext db,
    IInstanceSettingsStore store,
    ICurrentUser currentUser,
    IDataProtectionProvider protection,
    IDiscordWebhookClient discord,
    ITelegramBotClient telegram,
    IClock clock) : IChatSettingsService
{
    public async Task<DiscordSettingsResponse> GetDiscordAsync(CancellationToken cancellationToken)
    {
        var settings = await StoredSettings.ReadAsync(db, store, cancellationToken);
        var hasWebhook = settings.Discord.HasSecret;
        return new DiscordSettingsResponse(
            settings.Discord.Enabled,
            hasWebhook,
            settings.Discord.LastDeliveredAt,
            settings.Discord.LastError,
            settings.Discord.DisabledByProviderAt is not null,
            hasWebhook && DiscordWebhookSecret.Read(protection, settings.Discord.ProtectedSecret).IsFailure);
    }

    public async Task<Result<DiscordSettingsResponse>> UpdateDiscordAsync(
        UpdateDiscordSettingsRequest request,
        CancellationToken cancellationToken)
    {
        var url = OptionalText.Normalize(request.WebhookUrl);
        return await UpdateAsync(settings => ApplyDiscord(settings, request, url), cancellationToken) is { } failed
            ? failed
            : await GetDiscordAsync(cancellationToken);
    }

    public Task<Result> SendTestDiscordAsync(CancellationToken cancellationToken) =>
        SendTestAsync(
            settings => settings.Discord,
            settings => settings.Discord.HasSecret,
            "No Discord webhook is saved.",
            settings => DiscordWebhookSecret.Read(protection, settings.Discord.ProtectedSecret),
            async (_, target, language, product) => (await discord.SendAsync(
                target,
                new DiscordPost(NotificationTexts.DiscordTest(language, product), DiscordText.Username(product)),
                cancellationToken)).Error,
            ErrorCodes.DiscordWebhookGone,
            cancellationToken);

    public async Task<TelegramSettingsResponse> GetTelegramAsync(CancellationToken cancellationToken)
    {
        var settings = await StoredSettings.ReadAsync(db, store, cancellationToken);
        var hasToken = settings.Telegram.HasSecret;
        return new TelegramSettingsResponse(
            settings.Telegram.Enabled,
            hasToken,
            settings.TelegramChatId,
            settings.Telegram.LastDeliveredAt,
            settings.Telegram.LastError,
            settings.Telegram.DisabledByProviderAt is not null,
            hasToken && TelegramTokenSecret.Read(protection, settings.Telegram.ProtectedSecret).IsFailure);
    }

    public async Task<Result<TelegramSettingsResponse>> UpdateTelegramAsync(
        UpdateTelegramSettingsRequest request,
        CancellationToken cancellationToken)
    {
        var token = OptionalText.Normalize(request.BotToken);
        return await UpdateAsync(settings => ApplyTelegram(settings, request, token), cancellationToken) is { } failed
            ? failed
            : await GetTelegramAsync(cancellationToken);
    }

    public Task<Result> SendTestTelegramAsync(CancellationToken cancellationToken) =>
        SendTestAsync(
            settings => settings.Telegram,
            settings => settings is { Telegram.HasSecret: true, TelegramChatId: not null },
            "No Telegram bot token and group are saved.",
            settings => TelegramTokenSecret.Read(protection, settings.Telegram.ProtectedSecret),
            async (settings, botToken, language, product) =>
                (await telegram.SendAsync(settings, botToken, NotificationTexts.TelegramTest(language, product), cancellationToken)).Error,
            ErrorCodes.TelegramBotRemoved,
            cancellationToken);

    private Task<DomainError?> UpdateAsync(Func<InstanceSettings, DomainError?> apply, CancellationToken cancellationToken) =>
        StoredSettings.UpdateAsync(db, store, settings => Task.FromResult(apply(settings)), cancellationToken);

    private async Task<Result> SendTestAsync<TSecret>(
        Func<InstanceSettings, ChatChannelSettings> channel,
        Func<InstanceSettings, bool> ready,
        string missing,
        Func<InstanceSettings, Result<TSecret>> readSecret,
        Func<InstanceSettings, TSecret, string, string, Task<DomainError?>> send,
        string goneCode,
        CancellationToken cancellationToken)
    {
        var stored = await StoredSettings.FindAsync(db, cancellationToken);
        if (stored is null || !ready(stored))
        {
            return EntityLookup.NotFound(missing);
        }

        var secret = readSecret(stored);
        if (!secret.TryGetValue(out var value))
        {
            return secret.Error;
        }

        var settings = store.Current;
        var language = (await db.Users.FirstOrDefaultAsync(u => u.Id == currentUser.Id, cancellationToken))?.Language ?? settings.DefaultLanguage;
        var error = await send(stored, value, language, EmailTexts.Product(settings.InstanceName));

        channel(stored).RecordSend(clock.UtcNow, error?.Message, error?.Code == goneCode);
        await db.SaveChangesAsync(cancellationToken);
        return error is null ? Result.Success() : error;
    }

    private DomainError? ApplyDiscord(InstanceSettings settings, UpdateDiscordSettingsRequest request, string? url)
    {
        if (request.Enabled && url is null && !settings.Discord.HasSecret)
        {
            return new DomainError(
                ErrorCodes.DiscordInvalidWebhook,
                "Paste the webhook URL Discord gave you; it starts with https://discord.com/api/webhooks/.");
        }

        if (url is not null)
        {
            settings.Discord.ProtectedSecret = DiscordWebhookSecret.Protect(protection, url);
            settings.Discord.ClearProviderBlock();
        }

        settings.Discord.Enabled = request.Enabled;
        return null;
    }

    private DomainError? ApplyTelegram(InstanceSettings settings, UpdateTelegramSettingsRequest request, string? token)
    {
        if (request.Enabled && token is null && !settings.Telegram.HasSecret)
        {
            return new DomainError(
                ErrorCodes.TelegramInvalidToken,
                "Paste the token @BotFather gave you; it looks like 123456789:AAE….");
        }

        if (request.Enabled && request.ChatId is null)
        {
            return new DomainError(
                ErrorCodes.TelegramInvalidChat,
                "Enter the id of the Telegram group, a whole number such as -1001234567890.");
        }

        if (token is not null || request.ChatId != settings.TelegramChatId)
        {
            settings.Telegram.ClearProviderBlock();
        }

        if (token is not null)
        {
            settings.Telegram.ProtectedSecret = TelegramTokenSecret.Protect(protection, token);
        }

        settings.TelegramChatId = request.ChatId;
        settings.Telegram.Enabled = request.Enabled;
        return null;
    }
}
