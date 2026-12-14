using JxFinance.Common.Settings;
using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Infrastructure.Data;

namespace JxFinance.Endpoints.Settings.Services;

[RegisterService<IInstanceFlags>(LifeTime.Scoped)]
public sealed class InstanceFlags(AppDbContext db, IInstanceSettingsStore store) : IInstanceFlags
{
    public Task MarkSetupPendingAsync(bool pending, CancellationToken cancellationToken) =>
        StoredSettings.UpdateAsync(
            db,
            store,
            settings =>
            {
                settings.SetupPending = pending;
                return Task.FromResult<DomainError?>(null);
            },
            cancellationToken);

    public Task MarkDemoDataAsync(bool loaded, CancellationToken cancellationToken) =>
        StoredSettings.UpdateAsync(
            db,
            store,
            settings =>
            {
                settings.DemoData = loaded;
                if (!loaded)
                {
                    settings.DefaultAccountId = null;
                }

                return Task.FromResult<DomainError?>(null);
            },
            cancellationToken);
}
