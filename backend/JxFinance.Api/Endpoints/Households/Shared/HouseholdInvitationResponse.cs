using JxFinance.Domain.Households;

namespace JxFinance.Endpoints.Households.Shared;

public sealed record HouseholdInvitationResponse(Guid Id, string Email, HouseholdRole Role, DateTimeOffset InvitedAt);
