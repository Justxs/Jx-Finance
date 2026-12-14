using JxFinance.Endpoints.Auth.Login;
using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Auth.Interfaces;

public interface IAuthService
{
    Task<bool> IsSetupNeededAsync(CancellationToken cancellationToken);

    Task<Result<AppUser>> ProvisionAdminAsync(
        string email,
        string password,
        string displayName,
        CancellationToken cancellationToken);

    Task<Result<LoginResponse>> LoginAsync(LoginRequest request, CancellationToken cancellationToken);

    Task<Result<UserProfileResponse>> GetCurrentProfileAsync(CancellationToken cancellationToken);
}
