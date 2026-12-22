using System.Security.Claims;
using JxFinance.Domain.Households;

namespace JxFinance.Infrastructure.Auth;

public sealed class HttpCurrentUser(IHttpContextAccessor httpContextAccessor) : ICurrentUser
{
    public Guid Id
    {
        get
        {
            var principal = httpContextAccessor.HttpContext?.User;
            if (principal?.Identity?.IsAuthenticated is not true)
                return Guid.Empty;

            return Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var id) && id != Guid.Empty
                ? id
                : throw new InvalidOperationException("The authenticated principal carries no valid user id.");
        }
    }

    public HouseholdId? ActiveHouseholdId
    {
        get
        {
            var context = httpContextAccessor.HttpContext;
            if (context is null)
                return null;

            if (context.Items.TryGetValue(ActiveHousehold.ItemKey, out var value))
                return value as HouseholdId?;

            return Guid.TryParse(context.User.FindFirstValue(AuthClaims.ActiveHousehold), out var carried)
                ? new HouseholdId(carried)
                : null;
        }
    }

    public string? TokenName => httpContextAccessor.HttpContext?.User.FindFirstValue(AuthClaims.TokenName);
}
