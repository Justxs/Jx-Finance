using System.Globalization;
using System.Text;
using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Endpoints.Users.Interfaces;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Users.CreateUser;

public sealed record CreateUserRequest(string Email, string DisplayName, string Role, string Password)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(CultureInfo.InvariantCulture, $"Email = {Email}, DisplayName = {DisplayName}, Role = {Role}, {nameof(Password)} = {SecretText.Hidden}");
        return true;
    }
}

public sealed class CreateUserValidator : Validator<CreateUserRequest>
{
    public CreateUserValidator()
    {
        RuleFor(r => r.Email).IsEmailAddress();
        RuleFor(r => r.DisplayName).IsRequired().HasMaxLength(100);
        RuleFor(r => r.Password).IsNewPassword();
        RuleFor(r => r.Role).IsAppRole();
    }
}

public sealed class CreateUserSummary : Summary<CreateUserEndpoint, CreateUserRequest>
{
    public CreateUserSummary()
    {
        Summary = "Create a user";
        Description = "Provisions a user account with an initial password. There is no self-service "
            + "sign-up: accounts exist only because an administrator created them. Administrators only.";
        ExampleRequest = new CreateUserRequest("partner@example.com", "Partner", AppRoles.Member, "correct horse battery staple");
        RequestParam(r => r.Role, "Admin or Member.");
        RequestParam(r => r.Password, "Initial password; the user can change it from their profile.");
        Responses[201] = "The user was created. The Location header points at it.";
        Responses[400] = "Validation failed, or the email is already taken.";
        Responses[403] = "The signed-in user is not an administrator.";
    }
}

public sealed class CreateUserEndpoint(IUserService userService) : Endpoint<CreateUserRequest, UserProfileResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Users);
        Group<UsersGroup>();
        Roles(AppRoles.Admin);
        Description(d => d.ProducesCreated<UserProfileResponse>());
    }

    public override async Task HandleAsync(CreateUserRequest req, CancellationToken ct) =>
        await Send.CreatedOrProblemAsync(await userService.CreateAsync(req, ct), user => user.Id, ct);
}
