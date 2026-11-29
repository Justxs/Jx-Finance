using FluentValidation;
using JxFinance.Common.OpenApi;
using JxFinance.Common.Settings;
using JxFinance.Domain.Settings;
using JxFinance.Endpoints.Settings.Interfaces;
using JxFinance.Endpoints.Settings.Shared;
using JxFinance.Infrastructure.Auth;

namespace JxFinance.Endpoints.Settings.UpdateSettings;

public sealed record UpdateSettingsRequest(
    string? InstanceName,
    FeatureFlags Features,
    Currency ReportingCurrency,
    IReadOnlyList<Currency> EnabledCurrencies,
    bool ExchangeRateSyncEnabled,
    string DefaultLanguage,
    string TimeZone,
    FirstDayOfWeek FirstDayOfWeek,
    Guid? DefaultAccountId,
    int DefaultPageSize,
    bool SupportLinkEnabled);

public sealed class UpdateSettingsValidator : Validator<UpdateSettingsRequest>
{
    private static readonly int[] PageSizes = [10, 20, 50, 100];

    public UpdateSettingsValidator()
    {
        RuleFor(r => r.InstanceName).HasMaxLength(40);
        RuleFor(r => r.Features).IsPresent();
        RuleFor(r => r.ReportingCurrency).IsKnownEnum();
        RuleFor(r => r.EnabledCurrencies).IsPresent();
        RuleForEach(r => r.EnabledCurrencies).IsKnownEnum();
        RuleFor(r => r.DefaultLanguage)
            .Must(language => AppLanguages.All.Contains(language))
            .WithErrorCode(ErrorCodes.EnumInvalid)
            .WithMessage("Default language must be en or lt.");
        RuleFor(r => r.TimeZone)
            .Must(InstanceSettingsSnapshot.IsValidTimeZone)
            .WithErrorCode(ErrorCodes.EnumInvalid)
            .WithMessage("Time zone must be a valid IANA time zone id, such as Europe/Vilnius.");
        RuleFor(r => r.FirstDayOfWeek).IsKnownEnum();
        RuleFor(r => r.DefaultPageSize)
            .Must(size => PageSizes.Contains(size))
            .WithErrorCode(ErrorCodes.EnumInvalid)
            .WithMessage("Default page size must be 10, 20, 50 or 100.");
    }
}

public sealed class UpdateSettingsSummary : Summary<UpdateSettingsEndpoint, UpdateSettingsRequest>
{
    public UpdateSettingsSummary()
    {
        Summary = "Update installation settings";
        Description = "Administrators only. Replaces every installation-wide setting. A feature that is "
            + "turned off answers 404 with code feature.disabled on its routes and its background work "
            + "stops; its data is kept. Changing the reporting currency revalues every stored transaction "
            + "at the exchange rate for its own date and fails without saving anything if a rate is "
            + "missing. Budgets, goals, assets, debts, bills and net worth history keep their numbers.";
        RequestParam(r => r.InstanceName, "Shown beside the logo and in the browser tab. Null uses the product name.");
        RequestParam(r => r.EnabledCurrencies, "Currencies offered when entering data. The reporting currency is always included.");
        RequestParam(r => r.TimeZone, "IANA time zone id that decides what today and this month mean.");
        RequestParam(r => r.DefaultAccountId, "Account preselected when adding a transaction, if the user can see it.");
        RequestParam(r => r.SupportLinkEnabled, "Shows the Support on Ko-fi link in every user's sidebar. It is a plain external link, so turning it on makes no outbound request.");
        Responses[200] = "The saved settings.";
        Responses[400] = "Validation failed, or the reporting currency could not be changed because a rate is missing.";
        Responses[403] = "Only administrators can change settings.";
        Responses[409] = SummaryText.StaleSettings;
    }
}

public sealed class UpdateSettingsEndpoint(ISettingsService settingsService)
    : Endpoint<UpdateSettingsRequest, SettingsResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Settings);
        Group<SettingsGroup>();
        Roles(AppRoles.Admin);
        Description(d => d.ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(UpdateSettingsRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await settingsService.UpdateAsync(req, ct), ct);
}
