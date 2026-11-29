namespace JxFinance.Tests.Integration.Trash;

[Collection<NetWorthCollection>]
public sealed class RestoredTransactionLedgerTests(NetWorthFixture fixture) : IntegrationTestBase(fixture)
{
    [Fact]
    public async Task A_restored_transaction_counts_again_in_the_balance_the_budget_and_the_report()
    {
        using var member = await CreateUserClientAsync();
        var account = await CreateAccountAsync("1000.00", client: member);
        var category = await CreateCategoryAsync(client: member);
        await Seed.BudgetAsync(member, category, "500.00");
        var today = Iso(Today);
        var transaction = await CreateTransactionAsync(member, account, category, "expense", "40.00", today, "Maistas");

        var withIt = await ReadAsync(member, account);
        await member.DeleteAsync($"/api/transactions/{transaction.Id}", TestContext.Current.CancellationToken);
        var withoutIt = await ReadAsync(member, account);
        await member.PostAsJsonAsync("/api/trash/restore", new { kind = "transaction", entityId = transaction.Id }, TestContext.Current.CancellationToken);
        var again = await ReadAsync(member, account);

        Assert.Equal(new Ledger("960.00", "40.00", "40.00"), withIt);
        Assert.Equal(new Ledger("1000.00", "0.00", "0.00"), withoutIt);
        Assert.Equal(withIt, again);
    }

    private async Task<Ledger> ReadAsync(HttpClient client, Guid account)
    {
        var range = $"dateFrom={Iso(Today.AddDays(-1))}"
            + $"&dateTo={Iso(Today.AddDays(1))}";
        var budgets = await GetJsonAsync<List<BudgetDto>>(client, "/api/budgets");
        var report = await GetJsonAsync<ReportTotals>(client, $"/api/reports/summary?{range}");

        return new Ledger(await CurrentBalanceAsync(account, client), budgets.Single().Spent, report.TotalExpense);
    }

    private sealed record Ledger(string Balance, string BudgetSpent, string ReportExpense);

    private sealed record ReportTotals(string TotalExpense);
}
