using System.Globalization;
using System.IO.Compression;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using FastEndpoints.Testing;
using JxFinance.Domain.Accounts;
using JxFinance.Domain.Budgets;
using JxFinance.Domain.Goals;
using JxFinance.Domain.Transactions;
using JxFinance.Infrastructure.Auth;
using JxFinance.Infrastructure.BackgroundJobs;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace JxFinance.Tests.Support;

public abstract class IntegrationTestBase(ApiFixture fixture)
{
    private const string UserPassword = "Test-User-Password-123!";

    protected static async Task<string> ReadEntryAsync(ZipArchive archive, string name)
    {
        var cancellationToken = TestContext.Current.CancellationToken;
        var entry = Assert.IsType<ZipArchiveEntry>(archive.GetEntry(name));
        await using var stream = await entry.OpenAsync(cancellationToken);
        using var reader = new StreamReader(stream, Encoding.UTF8);
        return await reader.ReadToEndAsync(cancellationToken);
    }

    protected static string FillRouteParameters(string route) =>
        Regex.Replace(route, "{[^}]+}", Guid.NewGuid().ToString(), RegexOptions.None, TimeSpan.FromSeconds(1));

    protected HttpClient Client => fixture.Api;

    protected IServiceProvider Services => fixture.Services;

    protected string ConnectionString => fixture.ConnectionString;

    protected DateOnly Today => Services.GetRequiredService<IClock>().Today;

    protected TJob Job<TJob>(params object[] overrides) => ActivatorUtilities.CreateInstance<TJob>(Services, overrides);

    protected Task RunJobAsync<TJob>()
        where TJob : PeriodicJob =>
        Job<TJob>().RunOnceAsync(TestContext.Current.CancellationToken);

    protected static async Task<T> GetJsonAsync<T>(HttpClient client, string url) =>
        (await client.GetFromJsonAsync<T>(url, TestContext.Current.CancellationToken))!;

    protected HttpClient CreateClient(bool handleCookies = true)
    {
        var client = fixture.CreateClient(new ClientOptions { HandleCookies = handleCookies, AllowAutoRedirect = false });
        client.DefaultRequestHeaders.Add("X-Forwarded-For", Guid.NewGuid().ToString());
        return client;
    }

    protected async Task<TestUser> CreateUserAsync(string role = "Member")
    {
        var email = $"user-{Guid.NewGuid():N}@localhost";
        var created = await PostAsync<IdDto>(
            Client,
            "/api/users",
            new { email, displayName = "Test User", role, password = UserPassword });
        return new TestUser(created.Id, email, UserPassword);
    }

    protected async Task<HttpClient> LoginAsync(TestUser user)
    {
        var client = CreateClient();
        var response = await TryLoginAsync(client, user.Email, user.Password);
        response.EnsureSuccessStatusCode();
        return client;
    }

    protected static Task<HttpResponseMessage> TryLoginAsync(
        HttpClient client,
        string email,
        string password,
        string? twoFactorCode = null) =>
        client.PostAsJsonAsync(
            "/api/auth/login",
            new { email, password, rememberMe = false, twoFactorCode },
            TestContext.Current.CancellationToken);

    protected async Task<HttpClient> CreateUserClientAsync(string role = "Member") =>
        await LoginAsync(await CreateUserAsync(role));

    protected async Task<Guid> CreateAccountAsync(
        string startingBalance = "0.00",
        string type = "checking",
        string? currency = null,
        Guid? householdId = null,
        HttpClient? client = null)
    {
        var created = await PostAsync<IdDto>(
            client ?? Client,
            "/api/accounts",
            new
            {
                name = $"Account {Guid.NewGuid():N}",
                type,
                startingBalance,
                currency,
                scope = householdId is null ? "personal" : "shared",
                householdId,
            });
        return created.Id;
    }

    protected async Task<Guid> CreateCategoryAsync(string type = "expense", HttpClient? client = null) =>
        await Seed.CategoryAsync(client ?? Client, $"Category {Guid.NewGuid():N}", type);

    protected async Task<Guid> CreateTagAsync(string? name = null, Guid? householdId = null, HttpClient? client = null)
    {
        var created = await PostAsync<IdDto>(
            client ?? Client,
            "/api/tags",
            new
            {
                name = name ?? $"Tag {Guid.NewGuid():N}",
                scope = householdId is null ? "personal" : "shared",
                householdId,
            });
        return created.Id;
    }

    protected Task<Guid> CreateHouseholdAsync(params TestUser[] members) =>
        CreateHouseholdAsync(Client, null, members);

    protected async Task<Guid> CreateHouseholdAsync(HttpClient owner, string? name, params TestUser[] members)
    {
        var household = await Seed.HouseholdAsync(owner, name);
        foreach (var member in members)
        {
            using var memberClient = await LoginAsync(member);
            await Seed.JoinHouseholdAsync(owner, household, member, memberClient);
        }

        return household;
    }

    protected async Task<HouseholdPair> CreateHouseholdPairAsync()
    {
        var owner = await CreateUserAsync();
        var partner = await CreateUserAsync();
        var ownerClient = await LoginAsync(owner);
        var partnerClient = await LoginAsync(partner);
        var household = await Seed.HouseholdAsync(Client);
        await Seed.JoinHouseholdAsync(Client, household, owner, ownerClient);
        await Seed.JoinHouseholdAsync(Client, household, partner, partnerClient);
        return new HouseholdPair(owner, partner, ownerClient, partnerClient, household);
    }

    protected async Task<string> CurrentBalanceAsync(Guid accountId, HttpClient? client = null) =>
        (await (client ?? Client).GetFromJsonAsync<AccountDto>(
            $"/api/accounts/{accountId}",
            TestContext.Current.CancellationToken))!.CurrentBalance;

    protected static Task<TransactionDto> RecordTransactionAsync(HttpClient client, object transaction) =>
        PostAsync<TransactionDto>(client, "/api/transactions", transaction);

    protected static Task<TransactionDto> CreateTransactionAsync(
        HttpClient client,
        Guid accountId,
        Guid? categoryId,
        string type,
        string amount,
        string date,
        string? description = null) =>
        RecordTransactionAsync(client, new { accountId, categoryId, type, amount, date, description });

    protected static string NewSymbol() => $"T{Guid.NewGuid():N}"[..10].ToUpperInvariant();

    protected static async Task<Guid> CreateSecurityAsync(HttpClient client, string? symbol = null, string name = "Test fund") =>
        (await PostAsync<IdDto>(
            client,
            "/api/investments/securities",
            new { symbol = symbol ?? NewSymbol(), name, type = "etf", currency = "eur" })).Id;

    protected static async Task<Guid> RecordInvestmentAsync(HttpClient client, object entry) =>
        (await PostAsync<IdDto>(client, "/api/investments/transactions", entry)).Id;

    protected static Task<HttpResponseMessage> UploadFlexAsync(
        HttpClient client,
        Guid accountId,
        string xml = SampleFlexReport.Xml,
        Guid? fundingAccountId = null) =>
        UploadAsync(client, "/api/investments/import/interactive-brokers", "flex.xml", "text/xml", xml, accountId, fundingAccountId is { } funding ? ("fundingAccountId", funding.ToString()) : null);

    protected static Task<HttpResponseMessage> UploadCsvAsync(HttpClient client, Guid accountId, string csv) =>
        UploadAsync(client, "/api/import/preview", "export.csv", "text/csv", csv, accountId);

    protected static Task<HttpResponseMessage> UploadCamtAsync(HttpClient client, Guid accountId, string xml) =>
        UploadAsync(client, "/api/import/preview", "statement.xml", "application/xml", xml, accountId, ("format", "camt053"));

    protected static Task<T> PostAsync<T>(HttpClient client, string url, object body) =>
        Seed.PostAsync<T>(client, url, body);

    protected static Task<HttpResponseMessage> SendScopedAsync(
        HttpClient client,
        HttpMethod method,
        string url,
        Guid? household,
        object? body = null)
    {
        var request = new HttpRequestMessage(method, url) { Content = body is null ? null : JsonContent.Create(body) };
        if (household is { } active)
        {
            request.Headers.Add(ActiveHousehold.HeaderName, active.ToString());
        }

        return client.SendAsync(request, TestContext.Current.CancellationToken);
    }

    protected static async Task<T> GetScopedAsync<T>(HttpClient client, string url, Guid? household) =>
        await ReadOkAsync<T>(await SendScopedAsync(client, HttpMethod.Get, url, household));

    protected async Task<HttpResponseMessage> PutVersionedAsync(HttpClient client, string url, object body, uint? version = null)
    {
        var json = body is JsonObject given
            ? given.DeepClone().AsObject()
            : JsonSerializer.SerializeToNode(body, JsonSerializerOptions.Web)!.AsObject();
        json["version"] ??= version ?? await VersionOfAsync(url);
        return await client.PutAsJsonAsync(url, json, TestContext.Current.CancellationToken);
    }

    protected async Task AssertStaleUpdateRefusedAsync(string url, Func<int, object> edit)
    {
        var read = await VersionOfAsync(url);
        await AssertValidationErrorAsync(await Client.PutAsJsonAsync(url, edit(0), TestContext.Current.CancellationToken), "version");

        var first = await ReadOkAsync<JsonObject>(await PutVersionedAsync(Client, url, edit(1), read));
        var second = await PutVersionedAsync(Client, url, edit(2), read);

        await AssertProblemAsync(second, HttpStatusCode.Conflict, "conflict.stale");
        var fresh = first["version"]!.GetValue<uint>();
        Assert.NotEqual(read, fresh);
        Assert.Equal(fresh, await VersionOfAsync(url));
        (await PutVersionedAsync(Client, url, edit(3), fresh)).EnsureSuccessStatusCode();
    }

    protected Task<uint> VersionOfAsync(string url)
    {
        var segments = url.Split('/', StringSplitOptions.RemoveEmptyEntries);
        var id = Guid.Parse(segments[2]);
        return WithDbAsync(db => (segments[1] switch
        {
            "transactions" => db.Transactions.IgnoreQueryFilters().Where(t => t.Id == new TransactionId(id)).Select(t => t.Version),
            "accounts" => db.Accounts.IgnoreQueryFilters().Where(a => a.Id == new AccountId(id)).Select(a => a.Version),
            "budgets" => db.Budgets.IgnoreQueryFilters().Where(b => b.Id == new BudgetId(id)).Select(b => b.Version),
            "goals" => db.Goals.IgnoreQueryFilters().Where(g => g.Id == new GoalId(id)).Select(g => g.Version),
            _ => throw new ArgumentException($"{url} names no versioned record.", nameof(url)),
        }).SingleAsync(TestContext.Current.CancellationToken));
    }

    protected static async Task<T> ReadOkAsync<T>(HttpResponseMessage response)
    {
        Assert.True(
            response.IsSuccessStatusCode,
            $"{(int)response.StatusCode}: {await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken)}");
        return (await response.Content.ReadFromJsonAsync<T>(TestContext.Current.CancellationToken))!;
    }

    protected async Task<IAsyncDisposable> OverrideSettingsAsync(Action<JsonObject> change)
    {
        var original = (await Client.GetFromJsonAsync<JsonObject>("/api/settings", TestContext.Current.CancellationToken))!;
        var changed = original.DeepClone().AsObject();
        change(changed);
        await SaveSettingsAsync(changed);
        return new SettingsOverride(() => SaveSettingsAsync(original));
    }

    protected Task<IAsyncDisposable> ApiTokensOnAsync() =>
        OverrideSettingsAsync(settings => settings["features"]!["apiTokens"] = true);

    protected Task<IAsyncDisposable> LocationsOnAsync() =>
        OverrideSettingsAsync(settings => settings["features"]!["locations"] = true);

    protected Task<IAsyncDisposable> LearnedCategoriesOnAsync() =>
        OverrideSettingsAsync(settings => settings["features"]!["learnedCategories"] = true);

    protected HttpClient TokenClient(string token)
    {
        var client = CreateClient(handleCookies: false);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    protected async Task<(Guid Id, string Token)> IssueTokenAsync(
        Guid userId,
        DateTimeOffset? expiresAt = null,
        TokenAccess access = TokenAccess.Read,
        string name = "Seeded")
    {
        var issued = PersonalApiTokenFormat.Issue();
        var token = new PersonalApiToken
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Name = name,
            Prefix = issued.Prefix,
            SecretHash = issued.SecretHash,
            Access = access,
            CreatedAt = DateTimeOffset.UtcNow,
            ExpiresAt = expiresAt ?? DateTimeOffset.UtcNow.AddDays(30),
        };
        await WithDbAsync(async db =>
        {
            db.PersonalApiTokens.Add(token);
            await db.SaveChangesAsync(TestContext.Current.CancellationToken);
        });
        return (token.Id, issued.Token);
    }

    protected Task<IAsyncDisposable> FeatureOffAsync(string feature) =>
        OverrideSettingsAsync(settings => settings["features"]![feature] = false);

    protected Task<IAsyncDisposable> OnlyCurrenciesAsync(params string[] codes) =>
        OverrideSettingsAsync(settings => settings["enabledCurrencies"] = JsonSerializer.SerializeToNode(codes));

    protected async Task WithDbAsync(Func<AppDbContext, Task> work)
    {
        await using var scope = Services.CreateAsyncScope();
        await work(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    protected async Task<T> WithDbAsync<T>(Func<AppDbContext, Task<T>> work)
    {
        await using var scope = Services.CreateAsyncScope();
        return await work(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    protected async Task WithDbAsync(Guid userId, Func<AppDbContext, Task> work)
    {
        await using var scope = Services.CreateUserScope(userId);
        await work(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    protected async Task<T> WithDbAsync<T>(Guid userId, Func<AppDbContext, Task<T>> work)
    {
        await using var scope = Services.CreateUserScope(userId);
        return await work(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    protected Task<int> SqlAsync(FormattableString sql) =>
        WithDbAsync(db => db.Database.ExecuteSqlAsync(sql, TestContext.Current.CancellationToken));

    protected Task<T> SqlValueAsync<T>(FormattableString sql) =>
        WithDbAsync(db => db.Database.SqlQuery<T>(sql).SingleAsync(TestContext.Current.CancellationToken));

    protected static async Task AssertValidationErrorAsync(HttpResponseMessage response, string field)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>(TestContext.Current.CancellationToken);
        var fields = problem.GetProperty("errors").EnumerateArray().Select(e => e.GetProperty("name").GetString()).ToList();
        Assert.Contains(field, fields);
    }

    protected static async Task AssertRejectedAsync(HttpResponseMessage response, string reason)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(reason, await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
    }

    protected static async Task AssertProblemAsync(HttpResponseMessage response, HttpStatusCode status, string code)
    {
        var body = await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken);
        Assert.True(response.StatusCode == status, $"Expected {(int)status}, got {(int)response.StatusCode}: {body}");
        Assert.Contains($"\"{code}\"", body);
    }

    protected static string Iso(DateOnly date) => date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    protected string DateText(int daysAgo) => Iso(Today.AddDays(-daysAgo));

    protected static DateOnly StartOfWeek(DateOnly date, DayOfWeek firstDay) =>
        date.AddDays(-(((int)date.DayOfWeek - (int)firstDay + 7) % 7));

    protected static async Task<Guid> ExpenseAsync(HttpClient client, Guid account, string amount, string description) =>
        (await CreateTransactionAsync(client, account, null, "expense", amount, "2026-09-10", description)).Id;

    protected Task SpendAsync(Guid account, Guid category, string amount, DateOnly date) =>
        PostAsync<IdDto>(Client, "/api/transactions", new { accountId = account, categoryId = category, type = "expense", amount, date });

    protected static Task<PageDto<TransactionDto>> TransactionPageAsync(HttpClient client, string query) =>
        GetJsonAsync<PageDto<TransactionDto>>(client, $"/api/transactions?pageSize=50&{query}");

    protected static Task<T> ReportAsync<T>(HttpClient client, string query) =>
        GetJsonAsync<T>(client, $"/api/reports/summary?{query}");

    protected static Task<T> NetWorthAsync<T>(HttpClient client) => GetJsonAsync<T>(client, "/api/networth");

    protected static Task<T> ReviewAsync<T>(HttpClient client, string month) => GetJsonAsync<T>(client, $"/api/month-close/{month}");

    protected static Task<List<T>> DebtsAsync<T>(HttpClient client) => GetJsonAsync<List<T>>(client, "/api/debts");

    protected static async Task<T> DebtAsync<T>(HttpClient client, Guid debt) =>
        (await DebtsAsync<JsonObject>(client)).Single(d => d["id"]!.GetValue<Guid>() == debt).Deserialize<T>(JsonSerializerOptions.Web)!;

    protected static Task<List<T>> PaymentsAsync<T>(HttpClient client, Guid debt) => GetJsonAsync<List<T>>(client, $"/api/debts/{debt}/payments");

    protected static async Task SetPriceAsync(HttpClient client, Guid id, string lastPrice, string lastPriceDate) =>
        await ReadOkAsync<JsonObject>(await client.PutAsJsonAsync(
            $"/api/investments/securities/{id}/price",
            new { lastPrice, lastPriceDate },
            TestContext.Current.CancellationToken));

    protected static Task<PageDto<TrashRow>> TrashAsync(HttpClient client) => GetJsonAsync<PageDto<TrashRow>>(client, "/api/trash");

    protected static Task<HttpResponseMessage> RestoreFromTrashAsync(HttpClient client, string kind, Guid entityId) =>
        client.PostAsJsonAsync("/api/trash/restore", new { kind, entityId }, TestContext.Current.CancellationToken);

    protected static async Task<Guid> FoodAsync(HttpClient client) =>
        (await GetJsonAsync<List<NamedRow>>(client, "/api/categories")).Single(c => c.Name == "Food").Id;

    protected static async Task<Guid> AttachAsync(HttpClient client, Guid transactionId, byte[] file)
    {
        using var content = new MultipartFormDataContent();
        var part = new ByteArrayContent(file);
        part.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        content.Add(part, "file", "receipt.jpg");
        var response = await client.PostAsync($"/api/transactions/{transactionId}/attachments", content, TestContext.Current.CancellationToken);
        return (await ReadOkAsync<IdDto>(response)).Id;
    }

    protected async Task<List<NotificationDto>> UnreadRemindersAsync(Guid billId) =>
        [.. (await GetJsonAsync<List<NotificationDto>>(Client, "/api/notifications?unread=true")).Where(n => n.RelatedId == billId)];

    protected Task<int> BackdateBillAsync(Guid bill, DateOnly createdOn) =>
        SqlAsync($"""UPDATE "RecurringBills" SET "CreatedAt" = {Services.GetRequiredService<IClock>().StartOfDay(createdOn)} WHERE "Id" = {bill}""");

    protected async Task<List<DateTimeOffset>> UpdatedAtAsync(Guid[] ids)
    {
        List<DateTimeOffset> stamps = [];
        foreach (var id in ids)
        {
            stamps.Add(await SqlValueAsync<DateTimeOffset>($"""SELECT "UpdatedAt" AS "Value" FROM "Transactions" WHERE "Id" = {id}"""));
        }

        return stamps;
    }

    protected Task<decimal> StoredReportingAmountAsync(Guid id) =>
        SqlValueAsync<decimal>($"""SELECT "ReportingAmount" AS "Value" FROM "Transactions" WHERE "Id" = {id}""");

    protected static Dictionary<string, IssuedCookie> SetCookies(HttpResponseMessage response) =>
        response.Headers.GetValues("Set-Cookie")
            .Select(header =>
            {
                var separator = header.IndexOf(';');
                var pair = header[..separator].Split('=', 2);
                return new IssuedCookie(pair[0], pair[1], header[separator..].ToLowerInvariant());
            })
            .ToDictionary(cookie => cookie.Name);

    private static async Task<HttpResponseMessage> UploadAsync(
        HttpClient client,
        string url,
        string fileName,
        string contentType,
        string content,
        Guid accountId,
        (string Name, string Value)? field = null)
    {
        var file = new ByteArrayContent(Encoding.UTF8.GetBytes(content));
        file.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        using var form = new MultipartFormDataContent { { file, "file", fileName }, { new StringContent(accountId.ToString()), "accountId" } };
        if (field is { } extra)
        {
            form.Add(new StringContent(extra.Value), extra.Name);
        }

        return await client.PostAsync(url, form, TestContext.Current.CancellationToken);
    }

    private async Task SaveSettingsAsync(JsonObject settings)
    {
        var response = await Client.PutAsJsonAsync("/api/settings", settings, TestContext.Current.CancellationToken);
        Assert.True(response.IsSuccessStatusCode, await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
    }

    private sealed class SettingsOverride(Func<Task> restore) : IAsyncDisposable
    {
        public ValueTask DisposeAsync() => new(restore());
    }
}

public sealed record IssuedCookie(string Name, string Value, string Attributes);

public sealed record TestUser(Guid Id, string Email, string Password);

public sealed record HouseholdPair(
    TestUser Owner,
    TestUser Partner,
    HttpClient OwnerClient,
    HttpClient PartnerClient,
    Guid HouseholdId) : IDisposable
{
    public void Dispose()
    {
        OwnerClient.Dispose();
        PartnerClient.Dispose();
    }
}
