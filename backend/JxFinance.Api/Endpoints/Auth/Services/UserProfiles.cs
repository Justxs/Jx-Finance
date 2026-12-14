using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Infrastructure.Auth;
using Microsoft.AspNetCore.Identity;

namespace JxFinance.Endpoints.Auth.Services;

[RegisterService<IUserProfiles>(LifeTime.Scoped)]
public sealed class UserProfiles(UserManager<AppUser> userManager) : IUserProfiles
{
    public async Task<UserProfileResponse> ToProfileAsync(AppUser user)
    {
        var roles = await userManager.GetRolesAsync(user);
        return ToProfile(user, roles.Contains(AppRoles.Admin) ? AppRoles.Admin : AppRoles.Member);
    }

    public UserProfileResponse ToProfile(AppUser user, string role) => new(
        user.Id,
        user.Email!,
        user.DisplayName,
        role,
        user.TwoFactorEnabled,
        !user.IsDeactivated,
        user.EmailConfirmed,
        user.EmailNotificationTypes,
        user.DiscordNotificationTypes,
        user.TelegramNotificationTypes,
        user.Language,
        user.MonthlyDigestEverything,
        user.MonthlyDigestHouseholdIds);
}
