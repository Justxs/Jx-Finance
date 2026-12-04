using JxFinance.Infrastructure.BackgroundJobs;

namespace JxFinance.Tests.Unit;

public sealed class JobScheduleTests
{
    private static DateTimeOffset Utc(int month, int day, int hour, int minute = 0) =>
        new(2026, month, day, hour, minute, 0, TimeSpan.Zero);

    [Fact]
    public void An_interval_counts_from_the_previous_due_time()
    {
        var schedule = JobSchedule.Every(TimeSpan.FromHours(1));

        Assert.Equal(Utc(10, 2, 11), schedule.Next(Utc(10, 2, 10), Utc(10, 2, 10, 5)));
    }

    [Fact]
    public void An_interval_pass_that_overran_runs_again_at_once()
    {
        var schedule = JobSchedule.Every(TimeSpan.FromMinutes(15));

        Assert.Equal(Utc(10, 2, 10, 20), schedule.Next(Utc(10, 2, 10), Utc(10, 2, 10, 20)));
    }

    [Fact]
    public void A_cron_schedule_runs_at_that_time_in_utc()
    {
        var schedule = JobSchedule.Cron("0 8 * * *");

        Assert.Equal(Utc(10, 3, 8), schedule.Next(Utc(10, 2, 10), Utc(10, 2, 10)));
    }

    [Fact]
    public void A_cron_pass_that_woke_early_does_not_run_the_same_occurrence_twice()
    {
        var schedule = JobSchedule.Cron("0 8 * * *");
        var due = Utc(10, 3, 8);

        Assert.Equal(Utc(10, 4, 8), schedule.Next(due, due.AddMilliseconds(-10)));
    }
}
