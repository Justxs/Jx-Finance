using System.Globalization;
using System.Text;
using FluentValidation;
using JxFinance.Common.OpenApi;
using JxFinance.Common.Telegram;
using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Endpoints.Settings.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Settings.UpdateTelegramSettings;

public sealed record UpdateTelegramSettingsRequest(bool Enabled, string? BotToken, long? ChatId)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(CultureInfo.InvariantCulture, $"Enabled = {Enabled}, BotToken = {SecretText.Hidden}, ChatId = {ChatId}");
        return true;
    }
}

public sealed class UpdateTelegramSettingsValidator : Validator<UpdateTelegramSettingsRequest>
{
    public UpdateTelegramSettingsValidator()
    {
        RuleFor(r => r.BotToken)
            .Must(token => string.IsNullOrWhiteSpace(token) || TelegramBotToken.IsValid(token))
            .WithErrorCode(ErrorCodes.TelegramInvalidToken)
            .WithMessage("Paste the token @BotFather gave you; it looks like 123456789:AAE….");
        RuleFor(r => r.ChatId)
            .NotEqual(0)
            .WithErrorCode(ErrorCodes.TelegramInvalidChat)
            .WithMessage("Enter the id of the Telegram group, a whole number such as -1001234567890.");
    }
}

public sealed class UpdateTelegramSettingsSummary : Summary<UpdateTelegramSettingsEndpoint, UpdateTelegramSettingsRequest>
{
    public UpdateTelegramSettingsSummary()
    {
        Summary = "Save the installation's Telegram group";
        Description = "Stores the bot token and the id of the one Telegram group this installation posts to, and "
            + "switches outbound Telegram traffic on or off for everyone. Members then choose on their profile which "
            + "of their notifications are posted there, with their name in front. The token must be the one "
            + "@BotFather gave, of the form 123456789:AAE…, or the answer is 400 telegram.invalidToken; the chat id is "
            + "a whole number, negative for a group, and 0 answers telegram.invalidChat. Switching Telegram on without "
            + "a saved token answers telegram.invalidToken and without a chat id telegram.invalidChat. The token is "
            + "encrypted before it is stored and never returned. Leaving botToken empty keeps the stored one; a new "
            + "token or a new chat id clears the mark Telegram left on a bot it refused. While Telegram is off nothing "
            + "is queued or sent; messages that were already queued are not sent late but pruned after seven days. "
            + "Administrators only.";
        ExampleRequest = new UpdateTelegramSettingsRequest(
            true,
            "123456789:AAEhBP0av18z2kPqhh1EbM3Xyh9ZNeC9Q1k",
            -1001234567890);
        RequestParam(r => r.BotToken, "Leave empty to keep the stored token.");
        RequestParam(r => r.ChatId, "The group's id; null removes it.");
        Responses[200] = "The saved Telegram settings, without the bot token.";
        Responses[400] = "Validation failed, telegram.invalidToken or telegram.invalidChat.";
        Responses[403] = "Only administrators can change installation settings.";
        Responses[429] = "Too many changes from this client; wait and retry.";
        Responses[409] = SummaryText.StaleSettings;
    }
}

public sealed class UpdateTelegramSettingsEndpoint(ITelegramSettingsService telegramSettings)
    : Endpoint<UpdateTelegramSettingsRequest, TelegramSettingsResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Settings + "/telegram");
        Group<SettingsGroup>();
        Roles(AppRoles.Admin);
        Throttle(hitLimit: 20, durationSeconds: 300);
        Description(d => d.Produces(429).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(UpdateTelegramSettingsRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await telegramSettings.UpdateTelegramAsync(req, ct), ct);
}
