namespace JxFinance.Tests.Support;

public sealed class TestClock(DateTimeOffset? now = null) : IClock
{
    public DateTimeOffset UtcNow { get; set; } = now ?? DateTimeOffset.UtcNow;
}
