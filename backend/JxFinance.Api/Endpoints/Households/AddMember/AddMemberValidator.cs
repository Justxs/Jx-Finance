namespace JxFinance.Endpoints.Households.AddMember;

public sealed class AddMemberValidator : Validator<AddMemberRequest>
{
    public AddMemberValidator()
    {
        RuleFor(r => r.Email).IsEmailAddress();
        RuleFor(r => r.Role).IsKnownEnum();
    }
}
