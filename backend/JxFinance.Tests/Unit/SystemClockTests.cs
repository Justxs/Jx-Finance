using JxFinance.Infrastructure.Time;

namespace JxFinance.Tests.Unit;

public sealed class SystemClockTests
{
    private sealed class FixedTime(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }

    [Fact]
    public void Today_is_the_utc_date()
    {
        IClock clock = new SystemClock(new FixedTime(new DateTimeOffset(2027, 1, 1, 1, 30, 0, TimeSpan.FromHours(2))));

        Assert.Equal(new DateOnly(2026, 12, 31), clock.Today);
    }

    [Fact]
    public void Start_of_day_is_midnight_utc()
    {
        IClock clock = new SystemClock(TimeProvider.System);

        Assert.Equal(new DateTimeOffset(2026, 3, 29, 0, 0, 0, TimeSpan.Zero), clock.StartOfDay(new DateOnly(2026, 3, 29)));
    }
}
