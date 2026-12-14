using JxFinance.Infrastructure.Auth;
using Microsoft.AspNetCore.Identity;

namespace JxFinance.Endpoints.Auth.Services;

internal static class SignInAttempts
{
    public static readonly DomainError InvalidCode = new(ErrorCodes.TwoFactorInvalidCode, "Invalid authenticator code.");

    public static async Task<DomainError?> VerifyAsync(
        UserManager<AppUser> userManager,
        AppUser user,
        Func<Task<bool>> verify,
        DomainError rejected,
        bool completesSignIn)
    {
        var lockedOut = new DomainError(
            ErrorCodes.CredentialsLockedOut,
            "Too many failed attempts. Wait 15 minutes and try again.");
        if (await userManager.IsLockedOutAsync(user))
        {
            return lockedOut;
        }

        if (await verify())
        {
            if (completesSignIn && user.AccessFailedCount > 0)
            {
                await userManager.ResetAccessFailedCountAsync(user);
            }

            return null;
        }

        await userManager.AccessFailedAsync(user);
        return await userManager.IsLockedOutAsync(user) ? lockedOut : rejected;
    }
}
