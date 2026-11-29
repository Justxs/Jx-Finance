using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Endpoints.Users.Interfaces;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Users.GetUsers;

public sealed class GetUsersRequest
{
    public string? Search { get; init; }

    public string? Role { get; init; }

    public bool? IsActive { get; init; }

    public UserSortField? Sort { get; init; }

    public SortDirection? Direction { get; init; }
}

public sealed class GetUsersSummary : Summary<GetUsersEndpoint, GetUsersRequest>
{
    public GetUsersSummary()
    {
        Summary = "List users";
        Description = "Returns user accounts with their role and whether they are still active. "
            + "Filters are optional and combine with AND. Administrators only.";
        RequestParam(r => r.Search, "Case-insensitive match against the display name or email.");
        RequestParam(r => r.Role, "Keep only users in this role.");
        RequestParam(r => r.IsActive, "True for active accounts, false for deactivated ones.");
        RequestParam(r => r.Sort, "Field to sort by. Defaults to display name.");
        RequestParam(r => r.Direction, "Asc or Desc. Defaults to Asc.");
        Responses[200] = "The matching user accounts.";
        Responses[403] = "The signed-in user is not an administrator.";
    }
}

public sealed class GetUsersEndpoint(IUserService userService)
    : Endpoint<GetUsersRequest, IReadOnlyList<UserProfileResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Users);
        Group<UsersGroup>();
        Roles(AppRoles.Admin);
    }

    public override async Task HandleAsync(GetUsersRequest req, CancellationToken ct) =>
        await Send.OkAsync(await userService.GetAllAsync(req, ct), ct);
}

public enum UserSortField
{
    DisplayName,
    Email,
    Role,
    Status,
}
