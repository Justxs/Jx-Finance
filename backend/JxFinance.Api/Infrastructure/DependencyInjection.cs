using JxFinance.Common.Settings;
using JxFinance.Infrastructure.Auth;
using JxFinance.Infrastructure.Configuration;
using JxFinance.Infrastructure.Data;
using JxFinance.Infrastructure.Pdf;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Options;

namespace JxFinance.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        PdfFontResolver.Register();

        var connectionString = configuration.DefaultConnectionString();

        services.AddOptions<AppOptions>()
            .Bind(configuration.GetSection(AppOptions.SectionName))
            .Validate(options => InstanceSettingsSnapshot.IsValidTimeZone(options.TimeZone), "App:TimeZone is not a valid time zone id.")
            .ValidateOnStart();
        services.AddSingleton<IValidateOptions<AppOptions>, AppOptionsValidator>();

        services.TryAddSingleton(TimeProvider.System);
        services.AddSingleton<IClock, Time.SystemClock>();
        services.AddSingleton<Backups.BackupStore>();
        services.AddSingleton<Attachments.AttachmentStore>();
        services.AddSingleton(sp => new Imports.ImportInboxFolder(configuration[ConfigKeys.ImportInbox], sp.GetRequiredService<IClock>()));
        services.AddSingleton<Common.Email.IEmailTransport, Email.MailKitEmailTransport>();
        services.AddHttpContextAccessor();
        services.AddScoped<JobUser>();
        services.AddScoped<HttpCurrentUser>();
        services.AddScoped<ICurrentUser>(sp =>
            sp.GetRequiredService<JobUser>().User ?? (ICurrentUser)sp.GetRequiredService<HttpCurrentUser>());

        services.AddDbContext<AppDbContext>(options =>
            options.UseNpgsql(connectionString));

        services.AddIdentityCore<AppUser>(ConfigureIdentity)
            .AddRoles<AppRole>()
            .AddEntityFrameworkStores<AppDbContext>()
            .AddDefaultTokenProviders()
            .AddTokenProvider<EmailConfirmationTokenProvider>(EmailConfirmationTokenProviderOptions.ProviderName);

        services.AddScoped<IPasskeyHandler<AppUser>, PasskeyHandler<AppUser>>();
        services.AddScoped<PasskeyStateCookie>();
        services.AddOptions<IdentityPasskeyOptions>()
            .Configure<IOptions<AppOptions>>((passkeys, app) => PasskeySite.Configure(passkeys, app.Value.SiteUrl));

        var passwordResetMinutes = configuration.GetValue(
            $"{AppOptions.SectionName}:Email:PasswordResetMinutes",
            new EmailOptions().PasswordResetMinutes);
        services.Configure<DataProtectionTokenProviderOptions>(
            tokens => tokens.TokenLifespan = TimeSpan.FromMinutes(Math.Max(passwordResetMinutes, 1)));

        var keyDirectory = configuration[ConfigKeys.DataProtectionDirectory];
        var protection = services.AddDataProtection().SetApplicationName("JxFinance");
        if (!string.IsNullOrWhiteSpace(keyDirectory))
            protection.PersistKeysToFileSystem(new DirectoryInfo(keyDirectory));

        services.AddJwtCookieAuthentication(configuration);

        services.AddAuthorizationBuilder();

        return services;
    }

    public static void ConfigureIdentity(IdentityOptions options)
    {
        options.User.RequireUniqueEmail = true;
        options.Lockout.AllowedForNewUsers = true;
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
        options.Tokens.EmailConfirmationTokenProvider = EmailConfirmationTokenProviderOptions.ProviderName;
        options.Stores.SchemaVersion = IdentitySchemaVersions.Version3;
    }
}
