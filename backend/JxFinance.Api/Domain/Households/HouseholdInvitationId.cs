namespace JxFinance.Domain.Households;

public readonly record struct HouseholdInvitationId(Guid Value) : IStronglyTypedId<HouseholdInvitationId>
{
    public static HouseholdInvitationId From(Guid value) => new(value);

    public static HouseholdInvitationId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
