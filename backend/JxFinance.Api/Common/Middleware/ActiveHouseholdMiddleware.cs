using System.Security.Claims;
using JxFinance.Common.Mcp;
using JxFinance.Domain.Households;
using JxFinance.Infrastructure.Auth;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Common.Middleware;

public sealed class ActiveHouseholdMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context, AppDbContext db, ICurrentUser currentUser)
    {
        if (!TryRequested(context, out var requested))
        {
            await RefuseAsync(context);
            return;
        }

        if (requested is not null)
        {
            var userId = currentUser.Id;
            var householdId = requested.Value;
            var isMember = await db.HouseholdMemberships
                .AnyAsync(
                    m => m.HouseholdId == householdId
                        && m.UserId == userId
                        && db.Households.Any(h => h.Id == householdId),
                    context.RequestAborted);
            if (isMember)
            {
                context.Items[ActiveHousehold.ItemKey] = householdId;
                CarryIntoToolCalls(context, householdId);
            }
        }

        await next(context);
    }

    private static bool TryRequested(HttpContext context, out HouseholdId? requested)
    {
        requested = null;
        if (context.User.Identity?.IsAuthenticated is not true)
        {
            return true;
        }

        var header = context.Request.Headers[ActiveHousehold.HeaderName].ToString();
        var query = ActiveHousehold.TakesQueryScope(context.GetEndpoint())
            ? context.Request.Query[ActiveHousehold.QueryName].ToString()
            : string.Empty;

        if (header.Length > 0 && query.Length > 0 && !header.Equals(query, StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        var asked = header.Length > 0 ? header : query;
        requested = Guid.TryParse(asked, out var parsed) && parsed != Guid.Empty ? new HouseholdId(parsed) : null;
        return true;
    }

    private static void CarryIntoToolCalls(HttpContext context, HouseholdId householdId)
    {
        if (context.GetEndpoint()?.Metadata.GetMetadata<McpRoute>() is not null)
        {
            context.User.AddIdentity(new ClaimsIdentity([new Claim(AuthClaims.ActiveHousehold, householdId.Value.ToString())]));
        }
    }

    private static Task RefuseAsync(HttpContext context) =>
        ProblemResponses.WriteAsync(
            context,
            new DomainError(
                ErrorCodes.HouseholdScopeMismatch,
                $"The {ActiveHousehold.HeaderName} header and the {ActiveHousehold.QueryName} query parameter name two different households."));
}
