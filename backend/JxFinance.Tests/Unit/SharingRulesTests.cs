using FluentValidation;
using JxFinance.Common.Errors;
using JxFinance.Common.Sharing;

namespace JxFinance.Tests.Unit;

public sealed class SharingRulesTests
{
    [Fact]
    public void A_shared_input_without_a_household_is_refused()
    {
        var result = new InputValidator().Validate(new ShareableInput(Scope.Shared, null));

        var error = Assert.Single(result.Errors);
        Assert.Equal(nameof(ShareableInput.HouseholdId), error.PropertyName, ignoreCase: true);
        Assert.Equal(ErrorCodes.HouseholdRequired, error.ErrorCode);
        Assert.Equal("A shared widget needs a household.", error.ErrorMessage);
    }

    [Theory]
    [InlineData(Scope.Shared, true)]
    [InlineData(Scope.Personal, false)]
    [InlineData(Scope.Personal, true)]
    public void Personal_inputs_and_shared_inputs_with_a_household_are_accepted(Scope scope, bool hasHousehold)
    {
        var result = new InputValidator().Validate(new ShareableInput(scope, hasHousehold ? Guid.NewGuid() : null));

        Assert.True(result.IsValid);
    }


    private sealed class InputValidator : AbstractValidator<ShareableInput>
    {
        public InputValidator() => RuleFor(r => r.HouseholdId).RequiresHouseholdWhenShared("widget");
    }
}
