using System.Globalization;
using System.Text;
using FluentValidation;
using JxFinance.Common.Discord;
using JxFinance.Common.OpenApi;
using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Endpoints.Settings.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Settings.UpdateDiscordSettings;

public sealed record UpdateDiscordSettingsRequest(bool Enabled, string? WebhookUrl)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(CultureInfo.InvariantCulture, $"Enabled = {Enabled}, WebhookUrl = {SecretText.Hidden}");
        return true;
    }
}

public sealed class UpdateDiscordSettingsValidator : Validator<UpdateDiscordSettingsRequest>
{
    public UpdateDiscordSettingsValidator()
    {
        RuleFor(r => r.WebhookUrl)
            .Must(url => string.IsNullOrWhiteSpace(url) || DiscordWebhookUrl.IsValid(url))
            .WithErrorCode(ErrorCodes.DiscordInvalidWebhook)
            .WithMessage("Paste the webhook URL Discord gave you; it starts with https://discord.com/api/webhooks/.");
    }
}

public sealed class UpdateDiscordSettingsSummary : Summary<UpdateDiscordSettingsEndpoint, UpdateDiscordSettingsRequest>
{
    public UpdateDiscordSettingsSummary()
    {
        Summary = "Save the installation's Discord channel";
        Description = "Stores the webhook of the one Discord channel this installation posts to and switches outbound "
            + "Discord traffic on or off for everyone. Members then choose on their profile which of their "
            + "notifications are posted there, with their name in front. Only webhook URLs on discord.com, "
            + "discordapp.com, ptb.discord.com or canary.discord.com of the form "
            + "https://discord.com/api/webhooks/{id}/{token} are accepted; anything else answers 400 "
            + "discord.invalidWebhook, as does switching Discord on before a webhook is saved. The URL is encrypted "
            + "before it is stored and never returned. Leaving webhookUrl empty keeps the stored one; a new URL also "
            + "clears the mark Discord left on a webhook it no longer knows. While Discord is off nothing is queued "
            + "or sent; messages that were already queued are not sent late but pruned after seven days. "
            + "Administrators only.";
        ExampleRequest = new UpdateDiscordSettingsRequest(
            true,
            "https://discord.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyz");
        RequestParam(r => r.WebhookUrl, "Leave empty to keep the stored webhook.");
        Responses[200] = "The saved Discord settings, without the webhook URL.";
        Responses[400] = "Validation failed, or discord.invalidWebhook.";
        Responses[403] = "Only administrators can change installation settings.";
        Responses[429] = "Too many changes from this client; wait and retry.";
        Responses[409] = SummaryText.StaleSettings;
    }
}

public sealed class UpdateDiscordSettingsEndpoint(IDiscordSettingsService discordSettings)
    : Endpoint<UpdateDiscordSettingsRequest, DiscordSettingsResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Settings + "/discord");
        Group<SettingsGroup>();
        Roles(AppRoles.Admin);
        Throttle(hitLimit: 20, durationSeconds: 300);
        Description(d => d.Produces(429).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(UpdateDiscordSettingsRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await discordSettings.UpdateDiscordAsync(req, ct), ct);
}
