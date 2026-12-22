using System.Text.Json;
using JxFinance.Common.Mcp;
using JxFinance.Infrastructure.Auth;
using ModelContextProtocol.Client;
using ModelContextProtocol.Protocol;

namespace JxFinance.Tests.Integration.Auth;

[Collection<NotificationsCollection>]
public sealed class McpServerTests(NotificationsFixture fixture) : IntegrationTestBase(fixture)
{
    [Fact]
    public async Task A_read_token_connects_and_lists_reads_only_with_the_server_instructions()
    {
        await using var on = await ApiTokensOnAsync();
        var user = await CreateUserAsync();
        using var script = TokenClient((await IssueTokenAsync(user.Id)).Token);
        await using var mcp = await ConnectAsync(script);

        var tools = await mcp.ListToolsAsync(cancellationToken: TestContext.Current.CancellationToken);

        Assert.Equal(McpTools.ServerName, mcp.ServerInfo?.Name);
        Assert.Equal(McpTools.Instructions, mcp.ServerInstructions);
        Assert.Contains(tools, tool => tool.Name == "get_transactions");
        Assert.All(tools, tool => Assert.True(tool.ProtocolTool.Annotations?.ReadOnlyHint, $"{tool.Name} is listed to a read token."));
        Assert.DoesNotContain(tools, tool => tool.Name == "get_ping");
    }

    [Fact]
    public async Task A_read_and_write_token_lists_writes_with_an_idempotency_key_and_honest_hints()
    {
        await using var on = await ApiTokensOnAsync();
        var user = await CreateUserAsync();
        using var script = TokenClient((await IssueTokenAsync(user.Id, access: TokenAccess.ReadWrite)).Token);
        await using var mcp = await ConnectAsync(script);

        var tools = (await mcp.ListToolsAsync(cancellationToken: TestContext.Current.CancellationToken)).ToDictionary(tool => tool.Name, tool => tool.ProtocolTool);

        var create = tools["create_transaction"];
        Assert.Equal((false, false), (create.Annotations!.ReadOnlyHint, create.Annotations.DestructiveHint));
        Assert.True(create.InputSchema.GetProperty("properties").TryGetProperty(McpTools.IdempotencyKeyArgument, out _));
        Assert.True(tools["bulk_tag_transactions"].Annotations!.DestructiveHint);
        Assert.True(tools["delete_transaction"].Annotations!.DestructiveHint);
        Assert.False(tools["get_transactions"].InputSchema.GetProperty("properties").TryGetProperty(McpTools.IdempotencyKeyArgument, out _));
    }

    [Fact]
    public async Task A_switched_off_feature_hides_its_tools()
    {
        await using var on = await ApiTokensOnAsync();
        await using var off = await FeatureOffAsync("investments");
        var user = await CreateUserAsync();
        using var script = TokenClient((await IssueTokenAsync(user.Id)).Token);
        await using var mcp = await ConnectAsync(script);

        var tools = await mcp.ListToolsAsync(cancellationToken: TestContext.Current.CancellationToken);

        Assert.DoesNotContain(tools, tool => tool.Name == "get_portfolio");
        Assert.Contains(tools, tool => tool.Name == "get_accounts");
    }

    [Fact]
    public async Task A_browser_session_lists_no_tools()
    {
        await using var on = await ApiTokensOnAsync();
        using var browser = await CreateUserClientAsync();
        await using var mcp = await ConnectAsync(browser);

        Assert.Empty(await mcp.ListToolsAsync(cancellationToken: TestContext.Current.CancellationToken));
    }

    [Fact]
    public async Task A_read_token_reads_the_ledger_and_is_refused_a_write_tool()
    {
        await using var on = await ApiTokensOnAsync();
        var user = await CreateUserAsync();
        using var browser = await LoginAsync(user);
        var account = await CreateAccountAsync(client: browser);
        var recorded = await CreateTransactionAsync(browser, account, null, "expense", "7.30", "2026-09-01", "Bakery");
        using var script = TokenClient((await IssueTokenAsync(user.Id)).Token);
        await using var mcp = await ConnectAsync(script);

        var page = Read<PageDto<TransactionDto>>(await CallAsync(mcp, "get_transactions", new() { ["pageSize"] = 50 }));

        var refused = await CallAsync(mcp, "create_transaction", Expense(account, "1.00"));

        Assert.Equal(recorded.Id, Assert.Single(page.Items).Id);
        Assert.True(refused.IsError);
        Assert.Contains("not available", Text(refused), StringComparison.Ordinal);
        Assert.Single((await GetJsonAsync<PageDto<TransactionDto>>(browser, "/api/transactions")).Items);
    }

    [Fact]
    public async Task A_write_through_a_tool_names_the_token_in_the_household_activity()
    {
        await using var on = await ApiTokensOnAsync();
        using var pair = await CreateHouseholdPairAsync();
        var shared = await CreateAccountAsync(householdId: pair.HouseholdId, client: pair.OwnerClient);
        using var script = TokenClient((await IssueTokenAsync(pair.Owner.Id, access: TokenAccess.ReadWrite, name: "Claude")).Token);
        await using var mcp = await ConnectAsync(script);

        var created = Read<TransactionDto>(await CallAsync(mcp, "create_transaction", Expense(shared, "12.40")));

        Assert.Equal("api", created.Source);
        var events = await GetJsonAsync<PageDto<ActivityDto>>(pair.PartnerClient, $"/api/households/{pair.HouseholdId}/audit?pageSize=50");
        Assert.Equal("Claude", Assert.Single(events.Items, e => e.Action == "created" && e.EntityId == created.Id).ViaToken);
    }

    [Fact]
    public async Task A_retried_write_with_the_same_idempotency_key_is_recorded_once()
    {
        await using var on = await ApiTokensOnAsync();
        var user = await CreateUserAsync();
        using var browser = await LoginAsync(user);
        var account = await CreateAccountAsync(client: browser);
        using var script = TokenClient((await IssueTokenAsync(user.Id, access: TokenAccess.ReadWrite)).Token);
        await using var mcp = await ConnectAsync(script);
        var key = Guid.NewGuid().ToString();

        var first = Read<TransactionDto>(await CallAsync(mcp, "create_transaction", Expense(account, "4.20", key)));
        var retried = Read<TransactionDto>(await CallAsync(mcp, "create_transaction", Expense(account, "4.20", key)));
        var reused = await CallAsync(mcp, "create_transaction", Expense(account, "9.99", key));
        var fresh = Read<TransactionDto>(await CallAsync(mcp, "create_transaction", Expense(account, "4.20", Guid.NewGuid().ToString())));

        Assert.Equal(first.Id, retried.Id);
        Assert.True(reused.IsError);
        Assert.Contains("idempotency.keyReused", Text(reused), StringComparison.Ordinal);
        Assert.NotEqual(first.Id, fresh.Id);
        Assert.Equal(2, (await GetJsonAsync<PageDto<TransactionDto>>(browser, "/api/transactions")).Total);
    }

    [Fact]
    public async Task A_connection_with_an_active_household_answers_like_the_api_under_that_household()
    {
        await using var on = await ApiTokensOnAsync();
        var user = await CreateUserAsync();
        using var browser = await LoginAsync(user);
        var first = await Seed.HouseholdAsync(browser);
        var second = await Seed.HouseholdAsync(browser);
        var inside = await CreateAccountAsync(householdId: first, client: browser);
        var outside = await CreateAccountAsync(householdId: second, client: browser);
        await CreateTransactionAsync(browser, inside, null, "expense", "3.00", "2026-09-01", "Inside");
        await CreateTransactionAsync(browser, outside, null, "expense", "5.00", "2026-09-01", "Outside");
        using var script = TokenClient((await IssueTokenAsync(user.Id)).Token);
        await using var scoped = await ConnectAsync(script, first);
        await using var everything = await ConnectAsync(script);

        var narrowed = Read<PageDto<TransactionDto>>(await CallAsync(scoped, "get_transactions", new() { ["pageSize"] = 50 }));
        var all = Read<PageDto<TransactionDto>>(await CallAsync(everything, "get_transactions", new() { ["pageSize"] = 50 }));
        var expected = await GetScopedAsync<PageDto<TransactionDto>>(browser, "/api/transactions?pageSize=50", first);

        Assert.Equal(expected.Items.Select(t => t.Id), narrowed.Items.Select(t => t.Id));
        Assert.DoesNotContain(narrowed.Items, t => t.AccountId == outside);
        Assert.Contains(all.Items, t => t.AccountId == outside);
    }

    private static async Task<McpClient> ConnectAsync(HttpClient client, Guid? household = null)
    {
        var transport = new HttpClientTransport(
            new HttpClientTransportOptions
            {
                Endpoint = new Uri(client.BaseAddress!, McpTools.Path),
                TransportMode = HttpTransportMode.StreamableHttp,
                EnableStandaloneGetStream = false,
                AdditionalHeaders = household is { } active ? new Dictionary<string, string> { [ActiveHousehold.HeaderName] = active.ToString() } : null,
            },
            client);
        return await McpClient.CreateAsync(transport, cancellationToken: TestContext.Current.CancellationToken);
    }

    private static async Task<CallToolResult> CallAsync(McpClient mcp, string tool, Dictionary<string, object?> arguments) =>
        await mcp.CallToolAsync(tool, arguments, cancellationToken: TestContext.Current.CancellationToken);

    private static string Text(CallToolResult result) => Assert.IsType<TextContentBlock>(Assert.Single(result.Content)).Text;

    private static T Read<T>(CallToolResult result)
    {
        Assert.False(result.IsError is true, Text(result));
        return JsonSerializer.Deserialize<T>(Text(result), JsonSerializerOptions.Web)!;
    }

    private static Dictionary<string, object?> Expense(Guid accountId, string amount, string? idempotencyKey = null)
    {
        var arguments = new Dictionary<string, object?>
        {
            ["accountId"] = accountId,
            ["type"] = "expense",
            ["amount"] = amount,
            ["date"] = "2026-09-01",
            ["description"] = "From an AI client",
        };
        if (idempotencyKey is not null)
        {
            arguments[McpTools.IdempotencyKeyArgument] = idempotencyKey;
        }

        return arguments;
    }

    private sealed record ActivityDto(Guid? EntityId, string Action, string? ViaToken);
}
