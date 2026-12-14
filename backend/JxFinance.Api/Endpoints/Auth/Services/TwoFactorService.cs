using System.Text.Encodings.Web;
using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Infrastructure.Auth;
using Microsoft.AspNetCore.Identity;

namespace JxFinance.Endpoints.Auth.Services;

[RegisterService<ITwoFactorService>(LifeTime.Scoped)]
public sealed class TwoFactorService(
    UserManager<AppUser> userManager,
    IReauthenticator reauthenticator,
    ISessionService sessions,
    IClock clock) : ITwoFactorService
{
    private static readonly DomainError UserMissing = EntityLookup.NotFound("The signed-in user no longer exists.");

    public async Task<Result<TwoFactorSetupResponse>> SetupTwoFactorAsync(string? password, CancellationToken cancellationToken)
    {
        if (await reauthenticator.CurrentAsync(cancellationToken) is not { } user)
        {
            return UserMissing;
        }

        if (user.TwoFactorEnabled)
        {
            return new DomainError(ErrorCodes.TwoFactorAlreadyEnabled, "Two-factor authentication is already on.");
        }

        var confirmed = await reauthenticator.ConfirmPasswordAsync(user, password);
        if (confirmed.IsFailure)
        {
            return confirmed.Error;
        }

        var sharedKey = await userManager.GetAuthenticatorKeyAsync(user);
        if (string.IsNullOrEmpty(sharedKey))
        {
            await userManager.ResetAuthenticatorKeyAsync(user);
            sharedKey = await userManager.GetAuthenticatorKeyAsync(user);
        }

        await sessions.RenewAsync(user, cancellationToken);
        return new TwoFactorSetupResponse(sharedKey!, BuildAuthenticatorUri(user.Email!, sharedKey!));
    }

    public async Task<Result<IReadOnlyList<string>>> EnableTwoFactorAsync(string code, CancellationToken cancellationToken)
    {
        if (await reauthenticator.CurrentAsync(cancellationToken) is not { } user)
        {
            return UserMissing;
        }

        var failure = await SignInAttempts.VerifyAsync(
            userManager,
            user,
            () => AuthenticatorCode.ConsumeAsync(userManager, user, code, clock.UtcNow),
            SignInAttempts.InvalidCode,
            completesSignIn: true);
        if (failure is not null)
        {
            return failure;
        }

        await userManager.SetTwoFactorEnabledAsync(user, true);
        var recoveryCodes = await userManager.GenerateNewTwoFactorRecoveryCodesAsync(user, 10);
        await sessions.RenewAsync(user, cancellationToken);

        return recoveryCodes!.ToList();
    }

    public async Task<Result> DisableTwoFactorAsync(string? password, CancellationToken cancellationToken)
    {
        var reauthenticated = await reauthenticator.ReauthenticateAsync(password, UserMissing, cancellationToken);
        if (!reauthenticated.TryGetValue(out var user))
        {
            return reauthenticated.Error;
        }

        await userManager.SetTwoFactorEnabledAsync(user, false);
        await userManager.ResetAuthenticatorKeyAsync(user);
        await sessions.RenewAsync(user, cancellationToken);
        return Result.Success();
    }

    private static string BuildAuthenticatorUri(string email, string sharedKey)
    {
        const string issuer = "Jx Finance";
        return $"otpauth://totp/{UrlEncoder.Default.Encode(issuer)}:{UrlEncoder.Default.Encode(email)}"
            + $"?secret={sharedKey}&issuer={UrlEncoder.Default.Encode(issuer)}&digits=6";
    }
}
