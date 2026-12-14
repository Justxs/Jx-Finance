using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Endpoints.Auth.Login;
using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Infrastructure.Auth;
using JxFinance.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Auth.Services;

[RegisterService<IAuthService>(LifeTime.Scoped)]
public sealed class AuthService(
    UserManager<AppUser> userManager,
    RoleManager<AppRole> roleManager,
    AppDbContext db,
    IReauthenticator reauthenticator,
    IUserProfiles profiles,
    ISessionService sessions,
    IInstanceFlags flags,
    IClock clock) : IAuthService
{
    private static readonly DomainError UserMissing = EntityLookup.NotFound("The signed-in user no longer exists.");

    public Task<bool> IsSetupNeededAsync(CancellationToken cancellationToken) =>
        userManager.Users.AllAsync(u => u.PasswordHash == null, cancellationToken);

    public async Task<Result<AppUser>> ProvisionAdminAsync(
        string email,
        string password,
        string displayName,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginLockedAsync(AppLock.FirstRunSetup, cancellationToken);
        if (!await IsSetupNeededAsync(cancellationToken))
        {
            return new DomainError(ErrorCodes.SetupAlreadyCompleted, "Setup has already been completed.");
        }

        var user = await userManager.Users.OrderBy(u => u.Id).FirstOrDefaultAsync(cancellationToken);
        IdentityResult identityResult;
        if (user is null)
        {
            user = new AppUser
            {
                Email = email,
                UserName = email,
                DisplayName = displayName,
                EmailConfirmed = true,
            };
            identityResult = await userManager.CreateAsync(user, password);
        }
        else
        {
            user.Email = email;
            user.UserName = email;
            user.DisplayName = displayName;
            user.EmailConfirmed = true;
            identityResult = await userManager.UpdateAsync(user);
            if (identityResult.Succeeded)
            {
                identityResult = await userManager.AddPasswordAsync(user, password);
            }
        }

        if (!identityResult.Succeeded)
        {
            return identityResult.ToDomainError();
        }

        await EnsureRolesExistAsync();
        if (await userManager.AddToRoleAsync(user, AppRoles.Admin) is { Succeeded: false } assigned)
        {
            return assigned.ToDomainError();
        }

        await StarterCategories.SeedAsync(db, user.Id, cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        await flags.MarkSetupPendingAsync(true, cancellationToken);
        await sessions.SignInAsync(user, rememberMe: false, cancellationToken);
        return user;
    }

    private async Task<Result<AppUser>> ValidateCredentialsAsync(
        string email,
        string password,
        CancellationToken cancellationToken)
    {
        var rejected = new DomainError(ErrorCodes.CredentialsInvalid, "Invalid email or password.");
        var user = await userManager.FindByEmailAsync(email);
        if (user is not { CanSignIn: true })
        {
            return rejected;
        }

        var failure = await SignInAttempts.VerifyAsync(
            userManager,
            user,
            () => userManager.CheckPasswordAsync(user, password),
            rejected,
            completesSignIn: !user.TwoFactorEnabled);
        return failure is null ? user : failure;
    }

    public async Task<Result<LoginResponse>> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var credentials = await ValidateCredentialsAsync(request.Email.Trim(), request.Password, cancellationToken);
        if (!credentials.TryGetValue(out var user))
        {
            return credentials.Error;
        }

        if (user.TwoFactorEnabled)
        {
            if (string.IsNullOrWhiteSpace(request.TwoFactorCode))
            {
                return new LoginResponse(true, null);
            }

            if (await ConsumeTwoFactorCodeAsync(user, request.TwoFactorCode) is { } failure)
            {
                return failure;
            }
        }

        await sessions.SignInAsync(user, request.RememberMe, cancellationToken);
        return new LoginResponse(false, await profiles.ToProfileAsync(user));
    }

    public async Task<Result<UserProfileResponse>> GetCurrentProfileAsync(CancellationToken cancellationToken) =>
        await reauthenticator.CurrentAsync(cancellationToken) is { } user ? await profiles.ToProfileAsync(user) : UserMissing;

    private Task<DomainError?> ConsumeTwoFactorCodeAsync(AppUser user, string code) =>
        SignInAttempts.VerifyAsync(
            userManager,
            user,
            async () => await AuthenticatorCode.ConsumeAsync(userManager, user, code, clock.UtcNow)
                || (await userManager.RedeemTwoFactorRecoveryCodeAsync(user, code)).Succeeded,
            SignInAttempts.InvalidCode,
            completesSignIn: true);

    private async Task EnsureRolesExistAsync()
    {
        foreach (var role in new[] { AppRoles.Admin, AppRoles.Member })
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new AppRole { Name = role });
            }
        }
    }
}
