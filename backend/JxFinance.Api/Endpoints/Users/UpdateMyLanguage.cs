using FluentValidation;
using JxFinance.Domain.Settings;
using JxFinance.Endpoints.Auth.Shared;
using JxFinance.Endpoints.Users.Interfaces;

namespace JxFinance.Endpoints.Users.UpdateMyLanguage;

public sealed record UpdateMyLanguageRequest(string Language);

public sealed class UpdateMyLanguageValidator : Validator<UpdateMyLanguageRequest>
{
    public UpdateMyLanguageValidator()
    {
        RuleFor(r => r.Language)
            .Must(language => AppLanguages.All.Contains(language))
            .WithErrorCode(ErrorCodes.EnumInvalid)
            .WithMessage("Language must be en or lt.");
    }
}

public sealed class UpdateMyLanguageSummary : Summary<UpdateMyLanguageEndpoint, UpdateMyLanguageRequest>
{
    public UpdateMyLanguageSummary()
    {
        Summary = "Save your language";
        Description = "Saves the language you picked in the interface, en or lt, so that every email, Discord and Telegram message "
            + "the server sends you is written in it. Until you save one, messages use the installation's default "
            + "language. The interface itself keeps its language per browser.";
        ExampleRequest = new UpdateMyLanguageRequest(AppLanguages.Lt);
        Responses[200] = "Your profile with the saved language.";
        Responses[400] = "Validation failed: the language is not en or lt.";
        Responses[429] = "Too many changes from this client; wait and retry.";
    }
}

public sealed class UpdateMyLanguageEndpoint(IUserService userService)
    : Endpoint<UpdateMyLanguageRequest, UserProfileResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Users + "/me/language");
        Group<UsersGroup>();
        Throttle(hitLimit: 20, durationSeconds: 300);
        Description(d => d.Produces(429));
    }

    public override async Task HandleAsync(UpdateMyLanguageRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await userService.UpdateOwnLanguageAsync(req, ct), ct);
}
