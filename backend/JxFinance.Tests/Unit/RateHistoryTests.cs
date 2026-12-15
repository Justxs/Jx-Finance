using JxFinance.Domain.ExchangeRates;
using JxFinance.Domain.Investments;

namespace JxFinance.Tests.Unit;

public class RateHistoryTests
{
    private static readonly DateOnly Friday = new(2026, 9, 18);

    [Fact]
    public void A_rate_entered_by_hand_wins_over_the_synced_rate_of_the_same_date()
    {
        var history = new RateHistory([Synced(Friday, Currency.Usd, 1.10m)], [Manual(Friday, Currency.Usd, 1.20m)]);

        Assert.Equal(1.20m, history.OnOrBefore(Friday).Rate(Currency.Eur, Currency.Usd));
    }

    [Fact]
    public void A_newer_synced_rate_replaces_an_older_rate_entered_by_hand()
    {
        var history = new RateHistory(
            [Synced(Friday, Currency.Usd, 1.10m)],
            [Manual(Friday.AddDays(-1), Currency.Usd, 1.20m)]);

        Assert.Equal(1.20m, history.OnOrBefore(Friday.AddDays(-1)).Rate(Currency.Eur, Currency.Usd));
        Assert.Equal(1.10m, history.OnOrBefore(Friday).Rate(Currency.Eur, Currency.Usd));
    }

    [Fact]
    public void A_rate_entered_on_a_weekend_keeps_the_other_currencies_of_the_last_business_day()
    {
        var sunday = Friday.AddDays(2);
        var history = new RateHistory(
            [Synced(Friday, Currency.Usd, 1.10m), Synced(Friday, Currency.Gbp, 0.80m)],
            [Manual(sunday, Currency.Usd, 1.20m)]);

        var table = history.OnOrBefore(sunday);

        Assert.Equal((sunday, Friday), (table.AsOf, table.SyncedAsOf));
        Assert.Equal(1.20m, table.Rate(Currency.Eur, Currency.Usd));
        Assert.Equal(0.80m, table.Rate(Currency.Eur, Currency.Gbp));
    }

    [Fact]
    public void A_currency_more_than_five_days_older_than_the_table_is_left_out()
    {
        var later = Friday.AddDays(RateTable.MaxGapDays + 1);
        var history = new RateHistory(
            [Synced(Friday, Currency.Usd, 1.10m), Synced(Friday, Currency.Gbp, 0.80m)],
            [Manual(later, Currency.Usd, 1.20m)]);

        var table = history.OnOrBefore(later);

        Assert.Equal(1.20m, table.Rate(Currency.Eur, Currency.Usd));
        Assert.Null(table.Rate(Currency.Eur, Currency.Gbp));
        Assert.True(table.IsFreshOn(later));
        Assert.False(table.IsSyncedFreshOn(later));
    }

    [Fact]
    public void Only_rates_entered_by_hand_leave_no_synced_date()
    {
        var history = new RateHistory([], [Manual(Friday, Currency.Usd, 1.20m)]);

        var table = history.OnOrBefore(Friday);

        Assert.Equal(1.20m, table.Rate(Currency.Eur, Currency.Usd));
        Assert.Null(table.SyncedAsOf);
        Assert.Same(RateTable.Empty, history.OnOrBefore(Friday.AddDays(-1)));
    }

    [Fact]
    public void Age_is_checked_for_both_sides_of_the_conversion_on_the_requested_day()
    {
        var history = new RateHistory(
            [Synced(Friday, Currency.Usd, 1.20m)],
            [Manual(Friday.AddDays(5), Currency.Gbp, 0.80m)]);

        Assert.Equal(80m, history.OnOrBefore(Friday.AddDays(5)).Convert(120m, Currency.Usd, Currency.Gbp));
        var later = history.OnOrBefore(Friday.AddDays(9));
        Assert.True(later.IsFreshOn(Friday.AddDays(9)));
        Assert.Null(later.Convert(120m, Currency.Usd, Currency.Gbp));
        Assert.Null(later.Convert(80m, Currency.Gbp, Currency.Usd));
        Assert.Equal(100m, later.Convert(80m, Currency.Gbp, Currency.Eur));
    }

    [Fact]
    public void A_holding_needs_a_recent_foreign_quote_even_when_there_are_no_newer_rates()
    {
        var position = new Position(new SecurityId(Guid.NewGuid()));
        position.Buy(Friday, 1m, 120m, 100m);
        var history = new RateHistory([Synced(Friday, Currency.Usd, 1.20m)], []);
        var stale = history.OnOrBefore(Friday.AddDays(6));

        Assert.Equal(new PositionValue(120m, null, false), position.Value(120m, Currency.Usd, stale, Currency.Eur));
        Assert.True(position.Value(120m, Currency.Usd, stale, Currency.Usd).IsComplete);
    }

    private static ExchangeRate Synced(DateOnly date, Currency currency, decimal rate) =>
        new() { Date = date, Currency = currency, Rate = rate };

    private static ManualExchangeRate Manual(DateOnly date, Currency currency, decimal rate) =>
        new() { Date = date, Currency = currency, Rate = rate };
}
