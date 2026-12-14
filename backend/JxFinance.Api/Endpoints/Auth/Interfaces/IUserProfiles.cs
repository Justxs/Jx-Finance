using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Auth.Interfaces;

public interface IUserProfiles
{
    Task<UserProfileResponse> ToProfileAsync(AppUser user);

    UserProfileResponse ToProfile(AppUser user, string role);
}
