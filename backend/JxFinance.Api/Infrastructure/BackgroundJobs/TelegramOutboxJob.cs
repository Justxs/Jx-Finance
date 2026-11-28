using System.Linq.Expressions;
using JxFinance.Common;
using JxFinance.Common.Errors;
using JxFinance.Common.Telegram;
using JxFinance.Domain.Common;
using JxFinance.Domain.Notifications;
using JxFinance.Domain.Settings;
using JxFinance.Infrastructure.Auth;
using Microsoft.AspNetCore.DataProtection;

namespace JxFinance.Infrastructure.BackgroundJobs;

public sealed class TelegramOutboxJob(
    IServiceScopeFactory scopeFactory,
    ILogger<TelegramOutboxJob> logger) : ChatOutboxJob(scopeFactory, logger)
{
    protected override string Name => "Telegram outbox drain";

    protected override ChatChannel Channel => ChatChannel.Telegram;

    protected override AppLock Lock => AppLock.TelegramOutbox;

    protected override bool IsActive(InstanceSettings settings) =>
        settings.Telegram.IsActive && settings.TelegramChatId is not null;

    protected override Expression<Func<AppUser, ChosenKinds>> Chosen =>
        u => new ChosenKinds(u.Id, u.TelegramNotificationTypes);

    protected override Result<Func<string, CancellationToken, Task<ChatSendResult>>> Open(
        IServiceProvider services,
        InstanceSettings settings)
    {
        var token = TelegramTokenSecret.Read(services.GetRequiredService<IDataProtectionProvider>(), settings.Telegram.ProtectedSecret);
        if (!token.TryGetValue(out var botToken))
        {
            return token.Error;
        }

        var client = services.GetRequiredService<ITelegramBotClient>();
        return new Func<string, CancellationToken, Task<ChatSendResult>>(async (content, ct) =>
        {
            var sent = await client.SendAsync(settings, botToken, content, ct);
            return new ChatSendResult(
                sent.Error,
                sent.Error?.Code == ErrorCodes.TelegramRateLimited ? sent.RetryAfter.GetValueOrDefault() : null,
                sent.Error?.Code == ErrorCodes.TelegramBotRemoved);
        });
    }
}
