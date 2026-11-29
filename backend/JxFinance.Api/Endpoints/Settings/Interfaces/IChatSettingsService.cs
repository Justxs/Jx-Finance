using JxFinance.Endpoints.Settings.Shared;
using JxFinance.Endpoints.Settings.UpdateDiscordSettings;
using JxFinance.Endpoints.Settings.UpdateTelegramSettings;

namespace JxFinance.Endpoints.Settings.Interfaces;

public interface IChatSettingsService
{
    Task<DiscordSettingsResponse> GetDiscordAsync(CancellationToken cancellationToken);

    Task<Result<DiscordSettingsResponse>> UpdateDiscordAsync(
        UpdateDiscordSettingsRequest request,
        CancellationToken cancellationToken);

    Task<Result> SendTestDiscordAsync(CancellationToken cancellationToken);

    Task<TelegramSettingsResponse> GetTelegramAsync(CancellationToken cancellationToken);

    Task<Result<TelegramSettingsResponse>> UpdateTelegramAsync(
        UpdateTelegramSettingsRequest request,
        CancellationToken cancellationToken);

    Task<Result> SendTestTelegramAsync(CancellationToken cancellationToken);
}
