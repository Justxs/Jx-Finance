namespace JxFinance.Tests.Integration.Accounts;

[Collection<InvestmentsCollection>]
public sealed class AccountFilterEndpointTests(InvestmentsFixture fixture) : IntegrationTestBase(fixture)
{
    [Fact]
    public async Task Filters_by_name_and_type_and_sorts_by_current_balance()
    {
        var marker = Guid.NewGuid().ToString("N")[..8];
        await CreateAsync($"Zeta {marker}", "savings", "300.00");
        await CreateAsync($"Alpha {marker}", "cash", "100.00");
        await CreateAsync($"Beta {marker}", "cash", "200.00");

        var byName = await GetJsonAsync<List<AccountDto>>(Client, $"/api/accounts?search={Uri.EscapeDataString(marker)}");
        Assert.Equal(3, byName!.Count);

        var byType = await GetJsonAsync<List<AccountDto>>(Client, $"/api/accounts?search={Uri.EscapeDataString(marker)}&type=cash");
        Assert.Equal(2, byType!.Count);
        Assert.All(byType, a => Assert.Equal("cash", a.Type));

        var byBalanceDesc = await GetJsonAsync<List<AccountDto>>(Client, $"/api/accounts?search={Uri.EscapeDataString(marker)}&sort=currentBalance&direction=desc");
        Assert.Equal(["300.00", "200.00", "100.00"], byBalanceDesc!.Select(a => a.CurrentBalance));

        var byNameAsc = await GetJsonAsync<List<AccountDto>>(Client, $"/api/accounts?search={Uri.EscapeDataString(marker)}&sort=name&direction=asc");
        Assert.Equal(
            [$"Alpha {marker}", $"Beta {marker}", $"Zeta {marker}"],
            byNameAsc!.Select(a => a.Name));
    }

    [Fact]
    public async Task A_credit_card_owes_a_negative_balance_and_filters_by_its_type()
    {
        using var member = await CreateUserClientAsync();
        var card = await CreateAccountAsync("-450.20", type: "creditCard", client: member);
        await CreateAccountAsync("100.00", client: member);
        await CreateTransactionAsync(member, card, null, "expense", "49.80", "2026-09-05", "Zara");

        var cards = await GetJsonAsync<List<AccountDto>>(member, "/api/accounts?type=creditCard");

        var listed = Assert.Single(cards!);
        Assert.Equal((card, "creditCard", "-500.00"), (listed.Id, listed.Type, listed.CurrentBalance));
    }

    [Fact]
    public async Task Name_search_treats_pattern_characters_as_text()
    {
        var marker = Guid.NewGuid().ToString("N")[..8];
        await CreateAsync($"{marker} 100%_done", "cash", "1.00");
        await CreateAsync($"{marker} 100 percent done", "cash", "1.00");

        var literal = await GetJsonAsync<List<AccountDto>>(Client, $"/api/accounts?search={Uri.EscapeDataString($"{marker} 100%_DONE")}");
        var wildcard = await GetJsonAsync<List<AccountDto>>(Client, $"/api/accounts?search={Uri.EscapeDataString($"{marker}%done")}");

        Assert.Equal($"{marker} 100%_done", Assert.Single(literal!).Name);
        Assert.Empty(wildcard!);
    }

    [Fact]
    public async Task Balances_as_of_a_date_count_only_rows_on_or_before_it()
    {
        using var member = await CreateUserClientAsync();
        var asOf = new DateOnly(Today.Year, Today.Month, 1).AddDays(-1);
        var account = await CreateAccountAsync("100.00", client: member);
        var idle = await CreateAccountAsync("10.00", client: member);
        await CreateTransactionAsync(member, account, null, "expense", "40.00", $"{asOf:yyyy-MM-dd}");
        await CreateTransactionAsync(member, account, null, "income", "25.00", $"{asOf.AddDays(1):yyyy-MM-dd}");

        var past = await GetJsonAsync<List<AccountDto>>(member, $"/api/accounts?asOf={asOf:yyyy-MM-dd}");
        var current = await GetJsonAsync<List<AccountDto>>(member, "/api/accounts");
        var malformed = await member.GetAsync("/api/accounts?asOf=not-a-date", TestContext.Current.CancellationToken);

        Assert.Equal(current.Select(a => a.Id), past.Select(a => a.Id));
        Assert.Equal(("60.00", "60.00"), (past.Single(a => a.Id == account).CurrentBalance, past.Single(a => a.Id == account).ReportingBalance));
        Assert.Equal("85.00", current.Single(a => a.Id == account).ReportingBalance);
        Assert.Equal("10.00", past.Single(a => a.Id == idle).ReportingBalance);
        await AssertValidationErrorAsync(malformed, "asOf");
    }

    private async Task CreateAsync(string name, string type, string startingBalance)
    {
        var response = await Client.PostAsJsonAsync("/api/accounts", new { name, type, startingBalance });
        response.EnsureSuccessStatusCode();
    }
}
