using System.Globalization;
using System.Text;
using FluentValidation;
using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Endpoints.Users.Interfaces;

namespace JxFinance.Endpoints.Users.UpdateMyProfile;

public sealed record UpdateMyProfileRequest(
    string DisplayName,
    string? CurrentPassword,
    string? NewPassword)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(
            CultureInfo.InvariantCulture,
            $"DisplayName = {DisplayName}, CurrentPassword = {SecretText.Hidden}, NewPassword = {SecretText.Hidden}");
        return true;
    }
}

public sealed class UpdateMyProfileValidator : Validator<UpdateMyProfileRequest>
{
    public UpdateMyProfileValidator()
    {
        RuleFor(r => r.DisplayName).IsRequired().HasMaxLength(100);
        RuleFor(r => r.NewPassword).HasMinLength(8).HasMaxLength(100);
        RuleFor(r => r.CurrentPassword).IsRequired()
            .WithMessage("Current password is required to set a new password.")
            .When(r => r.NewPassword is not null);
    }
}

public sealed class UpdateMyProfileSummary : Summary<UpdateMyProfileEndpoint, UpdateMyProfileRequest>
{
    public UpdateMyProfileSummary()
    {
        Summary = "Update your own profile";
        Description = "Changes your display name and, optionally, your password. "
            + "A password change needs the current password as well, and refreshes the session cookie so the browser "
            + "stays signed in. Any signed-in user may call it, not only administrators. "
            + "Which notifications are emailed is saved separately, through PUT users/me/email-notifications.";
        ExampleRequest = new UpdateMyProfileRequest("Justas", null, null);
        RequestParam(r => r.CurrentPassword, "Required only when newPassword is supplied.");
        RequestParam(r => r.NewPassword, "Omit to leave the password alone.");
        Responses[200] = "The updated profile.";
        Responses[400] = "Validation failed, or the current password was wrong.";
    }
}

public sealed class UpdateMyProfileEndpoint(IUserService userService) : Endpoint<UpdateMyProfileRequest, UserProfileResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Users + "/me");
        Group<UsersGroup>();
        Throttle(hitLimit: 10, durationSeconds: 300);
        Description(d => d.Produces(429));
    }

    public override async Task HandleAsync(UpdateMyProfileRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await userService.UpdateOwnProfileAsync(req, ct), ct);
}
