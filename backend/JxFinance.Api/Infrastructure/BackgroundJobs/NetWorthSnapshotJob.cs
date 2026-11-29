using JxFinance.Endpoints.NetWorth.Interfaces;

namespace JxFinance.Infrastructure.BackgroundJobs;

public sealed class NetWorthSnapshotJob(
    IServiceScopeFactory scopes,
    INetWorthSnapshotter snapshotter,
    ILogger<NetWorthSnapshotJob> logger) : PeriodicJob(scopes, logger)
{
    protected override string Name => "Net worth snapshot";

    protected override JobSchedule Schedule => JobSchedule.Every(TimeSpan.FromHours(1));


    protected override Task RunAsync(IServiceProvider services, CancellationToken ct) =>
        ForEachActiveUserAsync(services, userId => snapshotter.SnapshotAsync(userId, ct), ct);
}
