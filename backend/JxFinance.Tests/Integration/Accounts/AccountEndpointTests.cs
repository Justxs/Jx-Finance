namespace JxFinance.Tests.Integration.Accounts;

[Collection<InvestmentsCollection>]
public sealed class AccountEndpointTests(InvestmentsFixture fixture) : IntegrationTestBase(fixture)
{
    [Fact]
    public async Task Create_get_update_and_archive_an_account()
    {
        var created = await CreateAccountAsync("Checking main", "checking", "1200.00");
        Assert.Equal("1200.00", created.StartingBalance);
        Assert.Equal("1200.00", created.CurrentBalance);
        Assert.Equal("checking", created.Type);

        var listed = await GetJsonAsync<List<AccountDto>>(Client, "/api/accounts");
        Assert.Contains(listed!, a => a.Id == created.Id);

        var updateResponse = await PutVersionedAsync(Client,
            $"/api/accounts/{created.Id}",
            new { name = "Renamed", type = "savings", startingBalance = "900.50" });
        updateResponse.EnsureSuccessStatusCode();
        var updated = await updateResponse.Content.ReadFromJsonAsync<AccountDto>(TestContext.Current.CancellationToken);
        Assert.Equal("Renamed", updated!.Name);
        Assert.Equal("savings", updated.Type);
        Assert.Equal("900.50", updated.CurrentBalance);

        var deleteResponse = await Client.DeleteAsync($"/api/accounts/{created.Id}", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

        var afterDelete = await Client.GetAsync($"/api/accounts/{created.Id}", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.NotFound, afterDelete.StatusCode);

        var listAfterDelete = await GetJsonAsync<List<AccountDto>>(Client, "/api/accounts");
        Assert.DoesNotContain(listAfterDelete!, a => a.Id == created.Id);
    }

    [Fact]
    public async Task Current_balance_reflects_income_and_expense_transactions()
    {
        var account = await CreateAccountAsync("Balance check", "cash", "100.00");

        await CreateTransactionAsync(Client, account.Id, null, "income", "50.00", "2026-06-01");
        await CreateTransactionAsync(Client, account.Id, null, "expense", "20.00", "2026-06-01");

        var fetched = await GetJsonAsync<AccountDto>(Client, $"/api/accounts/{account.Id}");
        Assert.Equal("130.00", fetched!.CurrentBalance);
        Assert.Equal("100.00", fetched.StartingBalance);
    }

    [Theory]
    [InlineData("12.345", null, "startingBalance")]
    [InlineData("0.00", "NOT-AN-IBAN", "iban")]
    public async Task Create_rejects_a_malformed_starting_balance_or_iban(string startingBalance, string? iban, string field)
    {
        var response = await Client.PostAsJsonAsync(
            "/api/accounts",
            new { name = "Bad", iban, type = "cash", startingBalance }, TestContext.Current.CancellationToken);
        await AssertValidationErrorAsync(response, field);
    }

    [Fact]
    public async Task Create_stores_description_and_normalizes_the_iban()
    {
        var response = await Client.PostAsJsonAsync(
            "/api/accounts",
            new
            {
                name = "With details",
                description = "  Main salary account  ",
                iban = "lt12 1000 0111 0100 1000",
                type = "checking",
                startingBalance = "0.00",
            }, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<AccountDto>(TestContext.Current.CancellationToken);
        Assert.Equal("Main salary account", created!.Description);
        Assert.Equal("LT121000011101001000", created.Iban);
    }

    private async Task<AccountDto> CreateAccountAsync(string name, string type, string startingBalance)
    {
        var response = await Client.PostAsJsonAsync(
            "/api/accounts",
            new { name, type, startingBalance });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<AccountDto>())!;
    }

    [Fact]
    public async Task An_update_from_a_version_someone_already_changed_is_refused()
    {
        var created = await CreateAccountAsync("Contested", "checking", "10.00");

        await AssertStaleUpdateRefusedAsync(
            $"/api/accounts/{created.Id}",
            step => new { name = $"Contested {step}", type = "checking", startingBalance = "10.00" });
    }
}
