using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Infrastructure.Auth;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Auth.Services;

[RegisterService<IReauthenticator>(LifeTime.Scoped)]
public sealed class Reauthenticator(UserManager<AppUser> userManager, ICurrentUser currentUser) : IReauthenticator
{
    public Task<AppUser?> CurrentAsync(CancellationToken cancellationToken)
    {
        var userId = currentUser.Id;
        return userManager.Users.FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
    }

    public async Task<Result> ConfirmPasswordAsync(AppUser user, string? password)
    {
        var failure = await SignInAttempts.VerifyAsync(
            userManager,
            user,
            async () => !string.IsNullOrWhiteSpace(password) && await userManager.CheckPasswordAsync(user, password),
            new DomainError(ErrorCodes.PasswordIncorrect, "The password could not be confirmed."),
            completesSignIn: true);
        return failure ?? Result.Success();
    }

    public async Task<Result<AppUser>> ReauthenticateAsync(
        string? password,
        DomainError missing,
        CancellationToken cancellationToken)
    {
        if (await CurrentAsync(cancellationToken) is not { } user)
        {
            return missing;
        }

        var confirmed = await ConfirmPasswordAsync(user, password);
        return confirmed.IsSuccess ? user : confirmed.Error;
    }
}
