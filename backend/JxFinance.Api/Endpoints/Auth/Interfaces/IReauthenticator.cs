using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Auth.Interfaces;

public interface IReauthenticator
{
    Task<AppUser?> CurrentAsync(CancellationToken cancellationToken);

    Task<Result> ConfirmPasswordAsync(AppUser user, string? password);

    Task<Result<AppUser>> ReauthenticateAsync(
        string? password,
        DomainError missing,
        CancellationToken cancellationToken);
}
