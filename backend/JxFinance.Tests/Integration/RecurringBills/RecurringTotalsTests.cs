using JxFinance.Domain.RecurringBills;

namespace JxFinance.Tests.Integration.RecurringBills;

[Collection<ImportsCollection>]
public sealed class RecurringTotalsTests(ImportsFixture fixture) : IntegrationTestBase(fixture)
{
    private const string Url = "/api/recurring-bills/totals";

    [Fact]
    public async Task Each_cadence_is_normalized_to_a_month_and_a_year_and_income_is_summed_apart()
    {
        using var client = await CreateUserClientAsync();
        var main = await CreateAccountAsync("1000.00", client: client);
        var savings = await CreateAccountAsync("0.00", client: client);
        var due = Today.AddDays(3);
        await Seed.RecurringBillAsync(client, due, "Cleaner", "expense", amount: "10.00", accountId: main, cadence: "weekly");
        await Seed.RecurringBillAsync(client, due, "Phone", "expense", amount: "30.00", accountId: main);
        await Seed.RecurringBillAsync(client, due, "Water", "expense", amount: "60.00", accountId: main, cadence: "quarterly");
        await Seed.RecurringBillAsync(client, due, "Insurance", "expense", amount: "120.00", accountId: main, cadence: "yearly");
        await Seed.RecurringBillAsync(client, due, "Salary", "income", amount: "2000.00", accountId: main);
        await Seed.RecurringBillAsync(client, due, "Saving", "transfer", amount: "500.00", accountId: main, toAccountId: savings);

        var totals = await TotalsAsync(client);

        Assert.Equal(("103.33", "1240.00"), (totals.MonthlyOut, totals.YearlyOut));
        Assert.Equal(("2000.00", "24000.00"), (totals.MonthlyIn, totals.YearlyIn));
        Assert.Equal((false, 0), (totals.Partial, totals.Unpriced));
        Assert.Empty(totals.PossiblyCancelled);
    }

    [Fact]
    public async Task A_variable_entry_counts_at_its_estimate_and_makes_the_totals_partial()
    {
        using var client = await CreateUserClientAsync();
        var account = await CreateAccountAsync("1000.00", client: client);
        await Seed.RecurringBillAsync(client, Today.AddDays(4), "Water", "expense", amount: null, accountId: account, kind: "variable", matchKey: "VILNIAUS VANDENYS");
        await CreateTransactionAsync(client, account, null, "expense", "20.00", Iso(Today.AddDays(-60)), "VILNIAUS VANDENYS 554433");
        await CreateTransactionAsync(client, account, null, "expense", "23.00", Iso(Today.AddDays(-30)), "Vilniaus vandenys 998877");

        var totals = await TotalsAsync(client);

        Assert.Equal(("21.50", "258.00", true), (totals.MonthlyOut, totals.YearlyOut, totals.Partial));
    }

    [Fact]
    public async Task A_currency_without_a_rate_is_left_out_and_an_entry_without_an_amount_is_counted_as_unpriced()
    {
        using var client = await CreateUserClientAsync();
        var kronor = await CreateAccountAsync("1000.00", currency: "sek", client: client);
        var euros = await CreateAccountAsync("1000.00", client: client);
        await Seed.RecurringBillAsync(client, Today.AddDays(2), "Swedish gym", "expense", amount: "300.00", accountId: kronor);
        await Seed.RecurringBillAsync(client, Today.AddDays(5), "Cash lessons", "expense", amount: "40.00", accountId: null);
        await Seed.RecurringBillAsync(client, Today.AddDays(6), "New meter", "expense", amount: null, accountId: euros, kind: "variable");

        var totals = await TotalsAsync(client);

        Assert.Equal(("0.00", true, 2), (totals.MonthlyOut, totals.Partial, totals.Unpriced));
    }

    [Fact]
    public async Task An_inactive_entry_is_left_out()
    {
        using var client = await CreateUserClientAsync();
        var account = await CreateAccountAsync("1000.00", client: client);
        var bill = await Seed.RecurringBillAsync(client, Today.AddDays(3), "Paused", "expense", amount: "10.00", accountId: account);
        await BackdateBillAsync(bill, Today.AddDays(-200));
        Assert.Equal(1, await SqlAsync($"""UPDATE "RecurringBills" SET "IsActive" = FALSE WHERE "Id" = {bill}"""));

        var totals = await TotalsAsync(client);

        Assert.Equal("0.00", totals.YearlyOut);
        Assert.Empty(totals.PossiblyCancelled);
    }

    [Fact]
    public async Task An_expense_no_row_paid_for_two_cycles_is_possibly_cancelled_until_a_payment_matches()
    {
        using var client = await CreateUserClientAsync();
        var account = await CreateAccountAsync("1000.00", client: client);
        var due = Today.AddDays(10);
        var lapsed = await Seed.RecurringBillAsync(client, due, "Streaming", "expense", amount: "9.99", accountId: account);
        var salary = await Seed.RecurringBillAsync(client, due, "Salary", "income", amount: "2000.00", accountId: account);
        var fresh = await Seed.RecurringBillAsync(client, due, "Gym", "expense", amount: "25.00", accountId: account);
        await BackdateBillAsync(lapsed, Today.AddDays(-200));
        await BackdateBillAsync(salary, Today.AddDays(-200));

        var before = await TotalsAsync(client);
        var lastMonth = RecurringBill.Retreat(due, RecurringBillCadence.Monthly, due.Day);
        await CreateTransactionAsync(client, account, null, "expense", "9.99", Iso(lastMonth.AddDays(1)), "STREAMING 4411");
        var after = await TotalsAsync(client);

        Assert.Equal(lapsed, Assert.Single(before.PossiblyCancelled));
        Assert.DoesNotContain(fresh, before.PossiblyCancelled);
        Assert.Empty(after.PossiblyCancelled);
    }

    [Fact]
    public async Task A_household_entry_counts_for_the_partner_and_the_active_household_narrows_it()
    {
        using var pair = await CreateHouseholdPairAsync();
        var shared = await CreateAccountAsync("100.00", householdId: pair.HouseholdId, client: pair.OwnerClient);
        var other = await Seed.HouseholdAsync(pair.OwnerClient);
        await Seed.RecurringBillAsync(pair.OwnerClient, Today.AddDays(4), "Shared rent", "expense", amount: "400.00", accountId: shared, householdId: pair.HouseholdId);

        var partner = await TotalsAsync(pair.PartnerClient);
        var narrowed = await GetScopedAsync<TotalsDto>(pair.OwnerClient, Url, other);
        var household = await GetScopedAsync<TotalsDto>(pair.OwnerClient, Url, pair.HouseholdId);

        Assert.Equal("400.00", partner.MonthlyOut);
        Assert.Equal("0.00", narrowed.MonthlyOut);
        Assert.Equal("4800.00", household.YearlyOut);
    }


    private static async Task<TotalsDto> TotalsAsync(HttpClient client) =>
        await GetJsonAsync<TotalsDto>(client, Url);



    private sealed record TotalsDto(
        string MonthlyOut,
        string YearlyOut,
        string MonthlyIn,
        string YearlyIn,
        bool Partial,
        int Unpriced,
        List<Guid> PossiblyCancelled);
}
