namespace JxFinance.Infrastructure.Time;

public sealed class UtcClock : IClock
{
    public DateTimeOffset UtcNow => TimeProvider.System.GetUtcNow();

    public TimeZoneInfo TimeZone => TimeZoneInfo.Utc;

    public DateTimeOffset StartOfDay(DateOnly date) => new(date.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
}
