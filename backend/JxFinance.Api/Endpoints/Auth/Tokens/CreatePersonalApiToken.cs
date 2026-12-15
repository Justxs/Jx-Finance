using System.Globalization;
using System.Text;
using FluentValidation;
using JxFinance.Endpoints.Auth.Interfaces;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Auth.Tokens;

public sealed record CreatePersonalApiTokenRequest(string Name, int ExpiresInDays, string Password, TokenAccess Access)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(CultureInfo.InvariantCulture, $"Name = {Name}, ExpiresInDays = {ExpiresInDays}, {nameof(Password)} = {SecretText.Hidden}, Access = {Access}");
        return true;
    }
}

public sealed class CreatePersonalApiTokenValidator : Validator<CreatePersonalApiTokenRequest>
{
    public CreatePersonalApiTokenValidator()
    {
        RuleFor(r => r.Name).IsRequired().HasMaxLength(PersonalApiToken.NameMaxLength);
        RuleFor(r => r.ExpiresInDays).IsWithin(1, PersonalApiToken.MaxLifetimeDays);
        RuleFor(r => r.ExpiresInDays)
            .Must((request, days) => request.Access != TokenAccess.ReadWrite || days <= PersonalApiToken.MaxWritableLifetimeDays)
            .WithErrorCode(ErrorCodes.RangeInvalid)
            .WithMessage($"A read-and-write token lives at most {PersonalApiToken.MaxWritableLifetimeDays} days.");
        RuleFor(r => r.Password).IsRequired();
        RuleFor(r => r.Access).IsKnownEnum();
    }
}

public sealed class CreatePersonalApiTokenSummary : Summary<CreatePersonalApiTokenEndpoint, CreatePersonalApiTokenRequest>
{
    public CreatePersonalApiTokenSummary()
    {
        Summary = "Create a personal API token";
        Description = "Confirms the account password and creates a token for scripts, spreadsheets and home automation. "
            + "The token is returned once, in this response, and never again: only its public prefix and a hash of "
            + "its secret are kept. Send it as Authorization: Bearer jxp_... to read what you read in the browser. "
            + "A read-and-write token can also record, change and delete transactions and transfers, set their category "
            + "or tags in bulk and confirm recurring entries; it lives at most 90 days. No token reaches administration, "
            + "sessions, tokens, settings, backups or attachments. The password counts toward the account lockout. "
            + "Needs the ApiTokens feature switch. Rate limited to five attempts per five minutes.";
        ExampleRequest = new CreatePersonalApiTokenRequest("Monthly spreadsheet", 90, "correct horse battery staple", TokenAccess.Read);
        RequestParam(r => r.Name, "A name for the list, at most 60 characters.");
        RequestParam(r => r.ExpiresInDays, "Days until the token stops working, from 1 to 365, at most 90 for a read-and-write token.");
        RequestParam(r => r.Password, "The account password.");
        RequestParam(r => r.Access, "What the token may do: read, or readWrite to record entries as well.");
        Responses[201] = "The token was created; the response holds the secret, once.";
        Responses[400] = "Validation failed, or the password was wrong (password.incorrect).";
        Responses[404] = "The ApiTokens feature is off (feature.disabled), or the session points at a user that no longer exists.";
        Responses[409] = "The account already holds ten tokens that have not expired (token.limitReached).";
        Responses[429] = "Too many attempts, or the account is locked after repeated failures.";
    }
}

public sealed class CreatePersonalApiTokenEndpoint(IPersonalApiTokenService tokenService)
    : Endpoint<CreatePersonalApiTokenRequest, CreatedPersonalApiTokenResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Auth + "/tokens");
        Group<ApiTokensGroup>();
        Throttle(5, 300);
        Description(d => d.ProducesCreated<CreatedPersonalApiTokenResponse>().Produces(429).ProducesProblemDetails(404).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(CreatePersonalApiTokenRequest req, CancellationToken ct) =>
        await Send.CreatedOrProblemAsync(
            await tokenService.CreateAsync(req, ct),
            token => token.Id,
            ct);
}
