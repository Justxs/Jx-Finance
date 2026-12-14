using JxFinance.Endpoints.Settings.Shared;
using JxFinance.Endpoints.Settings.UpdateSettings;

namespace JxFinance.Endpoints.Settings.Interfaces;

public interface ISettingsService
{
    Task<SettingsResponse> GetAsync(CancellationToken cancellationToken);

    PublicSettingsResponse GetPublic();

    SetupReadinessResponse GetReadiness();

    Task<Result<SettingsResponse>> UpdateAsync(UpdateSettingsRequest request, CancellationToken cancellationToken);
}
