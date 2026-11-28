using JxFinance.Domain.Common;

namespace JxFinance.Domain.Notifications;

public sealed class ChatMessage : OutboxMessage
{
    public const int DiscordMaxLength = 2000;
    public const int TelegramMaxLength = 4096;
    public const int ContentMaxLength = TelegramMaxLength;

    public ChatChannel Channel { get; set; }
    public Guid UserId { get; set; }
    public NotificationType NotificationType { get; set; }
    public string Content { get; set; } = string.Empty;
}
