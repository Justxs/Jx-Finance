namespace JxFinance.Endpoints.Auth.ForgotPassword;

public sealed class ForgotPasswordValidator : Validator<ForgotPasswordRequest>
{
    public ForgotPasswordValidator()
    {
        RuleFor(r => r.Email).IsEmailAddress();
    }
}
