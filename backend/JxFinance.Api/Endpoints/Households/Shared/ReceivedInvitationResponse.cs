using JxFinance.Domain.Households;

namespace JxFinance.Endpoints.Households.Shared;

public sealed record ReceivedInvitationResponse(
    Guid Id,
    Guid HouseholdId,
    string HouseholdName,
    string InvitedBy,
    HouseholdRole Role,
    DateTimeOffset InvitedAt);
