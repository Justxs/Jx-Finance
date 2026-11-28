namespace JxFinance.Domain.Settings;

public sealed class ChatChannelSettings
{
    public bool Enabled { get; set; }
    public string ProtectedSecret { get; set; } = string.Empty;
    public DateTimeOffset? LastDeliveredAt { get; set; }
    public string? LastError { get; set; }
    public DateTimeOffset? DisabledByProviderAt { get; set; }

    public bool HasSecret => ProtectedSecret.Length > 0;

    public bool IsActive => Enabled && HasSecret && DisabledByProviderAt is null;

    public void RecordSend(DateTimeOffset now, string? error, bool gone = false)
    {
        LastError = error;
        if (error is null)
        {
            LastDeliveredAt = now;
            DisabledByProviderAt = null;
        }
        else if (gone)
        {
            DisabledByProviderAt = now;
        }
    }

    public void ClearProviderBlock()
    {
        DisabledByProviderAt = null;
        LastError = null;
    }
}
