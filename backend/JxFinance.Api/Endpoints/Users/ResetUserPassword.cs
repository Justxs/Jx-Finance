using System.Globalization;
using System.Text;
using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Endpoints.Users.Interfaces;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Users.ResetUserPassword;

public sealed record ResetUserPasswordRequest(Guid Id, string NewPassword, string CurrentPassword, bool ResetTwoFactor = false)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(
            CultureInfo.InvariantCulture,
            $"Id = {Id}, NewPassword = {SecretText.Hidden}, CurrentPassword = {SecretText.Hidden}, "
            + $"ResetTwoFactor = {ResetTwoFactor}");
        return true;
    }
}

public sealed class ResetUserPasswordValidator : Validator<ResetUserPasswordRequest>
{
    public ResetUserPasswordValidator()
    {
        RuleFor(r => r.NewPassword).IsNewPassword();
        RuleFor(r => r.CurrentPassword).IsRequired().HasMaxLength(100);
    }
}

public sealed class ResetUserPasswordSummary : Summary<ResetUserPasswordEndpoint, ResetUserPasswordRequest>
{
    public ResetUserPasswordSummary()
    {
        Summary = "Set a new password for another user";
        Description = "Administrators only. For a user who forgot their password: the administrator chooses a "
            + "temporary password and hands it over outside the application, and the user changes it on their "
            + "profile after signing in. The administrator confirms the action with their own current password; "
            + "a wrong one answers password.incorrect, counts toward the administrator's sign-in lockout, and a "
            + "locked-out administrator answers credentials.lockedOut. The new password must satisfy the same "
            + "rules as any other password, otherwise password.tooWeak. Every session and personal API token of the target user is "
            + "revoked and their failed sign-in counter and temporary lockout are cleared; a deactivated user "
            + "stays deactivated. With resetTwoFactor the authenticator is switched off, the recovery codes "
            + "are invalidated and every passkey is removed as well, for a user who also lost their device. The target may be a member or "
            + "another administrator, never the caller: change your own password on the profile. Rate limited "
            + "to 10 calls per five minutes per client.";
        ExampleRequest = new ResetUserPasswordRequest(Guid.Empty, "Temporary-Password-123!", "correct horse battery staple", false);
        Params["id"] = "The user id. Takes precedence over the id in the body.";
        RequestParam(r => r.NewPassword, "The temporary password for the user, 8 to 100 characters.");
        RequestParam(r => r.CurrentPassword, "The current password of the signed-in administrator.");
        RequestParam(r => r.ResetTwoFactor, "Also switch off two-factor authentication, invalidate the recovery codes and remove every passkey. Default false.");
        Responses[200] = "The profile of the user after the reset.";
        Responses[400] = "The administrator's password is wrong, or the new password is missing or too weak.";
        Responses[403] = "The signed-in user is not an administrator, or is the target.";
        Responses[404] = "No such user.";
        Responses[429] = "Too many attempts or too many wrong passwords; wait and retry.";
    }
}

public sealed class ResetUserPasswordEndpoint(IUserService userService)
    : Endpoint<ResetUserPasswordRequest, UserProfileResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Users + "/{id}/reset-password");
        Group<UsersGroup>();
        Roles(AppRoles.Admin);
        Throttle(hitLimit: 10, durationSeconds: 300);
        Description(d => d.ProducesProblemDetails(404).Produces(429));
    }

    public override async Task HandleAsync(ResetUserPasswordRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await userService.ResetPasswordAsync(req, ct), ct);
}
