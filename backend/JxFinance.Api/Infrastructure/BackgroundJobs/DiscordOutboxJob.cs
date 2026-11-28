using System.Linq.Expressions;
using JxFinance.Common;
using JxFinance.Common.Discord;
using JxFinance.Common.Email;
using JxFinance.Common.Errors;
using JxFinance.Common.Settings;
using JxFinance.Domain.Common;
using JxFinance.Domain.Notifications;
using JxFinance.Domain.Settings;
using JxFinance.Infrastructure.Auth;
using Microsoft.AspNetCore.DataProtection;

namespace JxFinance.Infrastructure.BackgroundJobs;

public sealed class DiscordOutboxJob(
    IServiceScopeFactory scopeFactory,
    ILogger<DiscordOutboxJob> logger) : ChatOutboxJob(scopeFactory, logger)
{
    protected override string Name => "Discord outbox drain";

    protected override ChatChannel Channel => ChatChannel.Discord;

    protected override AppLock Lock => AppLock.DiscordOutbox;

    protected override Expression<Func<AppUser, ChosenKinds>> Chosen =>
        u => new ChosenKinds(u.Id, u.DiscordNotificationTypes);

    protected override Result<Func<string, CancellationToken, Task<ChatSendResult>>> Open(
        IServiceProvider services,
        InstanceSettings settings)
    {
        var target = DiscordWebhookSecret.Read(services.GetRequiredService<IDataProtectionProvider>(), settings.Discord.ProtectedSecret);
        if (!target.TryGetValue(out var destination))
        {
            return target.Error;
        }

        var client = services.GetRequiredService<IDiscordWebhookClient>();
        var username = DiscordText.Username(
            EmailTexts.Product(services.GetRequiredService<IInstanceSettingsStore>().Current.InstanceName));
        return new Func<string, CancellationToken, Task<ChatSendResult>>(async (content, ct) =>
        {
            var sent = await client.SendAsync(destination, new DiscordPost(content, username), ct);
            return new ChatSendResult(
                sent.Error,
                sent.Error?.Code == ErrorCodes.DiscordRateLimited ? sent.RetryAfter.GetValueOrDefault() : null,
                sent.Error?.Code == ErrorCodes.DiscordWebhookGone);
        });
    }
}
