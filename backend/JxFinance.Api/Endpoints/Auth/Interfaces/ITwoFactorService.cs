using JxFinance.Endpoints.Auth.Shared;

namespace JxFinance.Endpoints.Auth.Interfaces;

public interface ITwoFactorService
{
    Task<Result<TwoFactorSetupResponse>> SetupTwoFactorAsync(string? password, CancellationToken cancellationToken);

    Task<Result<IReadOnlyList<string>>> EnableTwoFactorAsync(string code, CancellationToken cancellationToken);

    Task<Result> DisableTwoFactorAsync(string? password, CancellationToken cancellationToken);
}
