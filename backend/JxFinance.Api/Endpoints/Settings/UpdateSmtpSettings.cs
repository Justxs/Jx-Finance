using System.Globalization;
using System.Text;
using FluentValidation;
using JxFinance.Common.OpenApi;
using JxFinance.Domain.Email;
using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Endpoints.Settings.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Settings.UpdateSmtpSettings;

public sealed record UpdateSmtpSettingsRequest(
    bool Enabled,
    string? Host,
    int Port,
    SmtpEncryption Encryption,
    string? UserName,
    string? Password,
    string? FromAddress,
    string? FromName)
{
    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(
            CultureInfo.InvariantCulture,
            $"Enabled = {Enabled}, Host = {Host}, Port = {Port}, Encryption = {Encryption}, UserName = {UserName}, "
            + $"{nameof(Password)} = {SecretText.Hidden}, FromAddress = {FromAddress}, FromName = {FromName}");
        return true;
    }
}

public sealed class UpdateSmtpSettingsValidator : Validator<UpdateSmtpSettingsRequest>
{
    public UpdateSmtpSettingsValidator()
    {
        RuleFor(r => r.Host).HasMaxLength(255);
        RuleFor(r => r.Host).IsRequired().When(r => r.Enabled);
        RuleFor(r => r.Port).IsWithin(1, 65535);
        RuleFor(r => r.Encryption).IsKnownEnum();
        RuleFor(r => r.Encryption)
            .NotEqual(SmtpEncryption.None)
            .When(r => !string.IsNullOrWhiteSpace(r.UserName))
            .WithErrorCode(ErrorCodes.EmailInsecureConnection)
            .WithMessage("A user name and password are only sent over an encrypted connection. Choose STARTTLS or SSL/TLS.");
        RuleFor(r => r.UserName).HasMaxLength(255);
        RuleFor(r => r.Password).HasMaxLength(255);
        RuleFor(r => r.FromAddress).HasMaxLength(320);
        RuleFor(r => r.FromAddress).IsEmail().When(r => !string.IsNullOrWhiteSpace(r.FromAddress));
        RuleFor(r => r.FromAddress).IsRequired().When(r => r.Enabled);
        RuleFor(r => r.FromName).HasMaxLength(100);
    }
}

public sealed class UpdateSmtpSettingsSummary : Summary<UpdateSmtpSettingsEndpoint, UpdateSmtpSettingsRequest>
{
    public UpdateSmtpSettingsSummary()
    {
        Summary = "Save the mail server of this installation";
        Description = "Stores the SMTP host, port, encryption mode, optional user name and password, and the sender "
            + "address and name, on the single installation settings row. The password is encrypted with ASP.NET Data "
            + "Protection before it is stored and is never returned: the response carries hasPassword instead. Leaving "
            + "password empty keeps the stored one, but only while the host and the user name stay the same: changing "
            + "either without a new password answers 400 email.passwordRequired, so a saved password is never sent to "
            + "another server or account. Clearing the user name clears the stored password with it, because an "
            + "anonymous relay has nothing to authenticate. A user name needs startTls or sslOnConnect: none with a user "
            + "name answers 400 email.insecureConnection, because credentials are never sent in plain text. Switching "
            + "enabled on needs a host and a sender address. Administrators only.";
        ExampleRequest = new UpdateSmtpSettingsRequest(
            true,
            "smtp.example.com",
            587,
            SmtpEncryption.StartTls,
            "finance@example.com",
            "app-password",
            "finance@example.com",
            "Jx Finance");
        RequestParam(r => r.Password, "Leave empty to keep the stored password; required when the host or user name changes.");
        RequestParam(
            r => r.Encryption,
            "startTls (the default, usually port 587; the server must offer STARTTLS), sslOnConnect (usually port 465) "
            + "or none, which is only accepted without a user name.");
        Responses[400] = "Invalid settings, email.insecureConnection, or email.passwordRequired.";
        Responses[200] = "The saved settings, without the password.";
        Responses[403] = "Only administrators can change installation settings.";
        Responses[409] = SummaryText.StaleSettings;
    }
}

public sealed class UpdateSmtpSettingsEndpoint(ISmtpSettingsService smtpSettings)
    : Endpoint<UpdateSmtpSettingsRequest, SmtpSettingsResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Settings + "/smtp");
        Group<SettingsGroup>();
        Roles(AppRoles.Admin);
        Description(d => d.ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(UpdateSmtpSettingsRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await smtpSettings.UpdateSmtpAsync(req, ct), ct);
}
