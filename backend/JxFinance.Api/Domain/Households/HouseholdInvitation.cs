namespace JxFinance.Domain.Households;

public sealed class HouseholdInvitation : EntityBase
{
    public HouseholdInvitationId Id { get; set; } = HouseholdInvitationId.New();
    public HouseholdId HouseholdId { get; set; }
    public required string Email { get; set; }
    public required string NormalizedEmail { get; set; }
    public HouseholdRole Role { get; set; }
    public Guid InvitedByUserId { get; set; }
}
