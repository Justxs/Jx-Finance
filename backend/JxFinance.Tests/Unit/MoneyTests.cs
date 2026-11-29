using System.Globalization;
using CsCheck;

namespace JxFinance.Tests.Unit;

public sealed class MoneyTests
{
    [Theory]
    [InlineData("1.005", "1.01")]
    [InlineData("-1.005", "-1.01")]
    [InlineData("1.004", "1.00")]
    [InlineData("2.675", "2.68")]
    public void Amounts_round_half_away_from_zero_to_cents(string raw, string expected) =>
        Assert.Equal(decimal.Parse(expected), new Money(decimal.Parse(raw), Currency.Eur).Amount);

    [Fact]
    public void Rounding_is_idempotent_and_symmetric_around_zero() =>
        Gen.Decimal[-1_000_000_000m, 1_000_000_000m].Sample(amount =>
        {
            Assert.Equal(Money.Round(amount), Money.Round(Money.Round(amount)));
            Assert.Equal(-Money.Round(amount), Money.Round(-amount));
        });

    [Fact]
    public void Adding_or_subtracting_a_plain_amount_rounds_the_result_to_cents() =>
        Gen.Select(Gen.Long[-100_000_000_000L, 100_000_000_000L], Gen.Decimal[-1_000_000m, 1_000_000m]).Sample((cents, change) =>
        {
            var money = new Money(cents / 100m, Currency.Eur);
            Assert.Equal(Money.Round(money.Amount + change), (money + change).Amount);
            Assert.Equal(Money.Round(money.Amount - change), (money - change).Amount);
        });

    [Theory]
    [InlineData("1234.5", "1234.50")]
    [InlineData("-0.05", "-0.05")]
    [InlineData("0", "0.00")]
    public void Text_has_two_decimals_and_a_point(string amount, string text) =>
        Assert.Equal(text, new Money(decimal.Parse(amount, CultureInfo.InvariantCulture), Currency.Eur).ToString());

    [Fact]
    public void Arithmetic_keeps_the_currency()
    {
        var total = new Money(10.10m, Currency.Usd) + new Money(0.05m, Currency.Usd) - new Money(0.15m, Currency.Usd);

        Assert.Equal(new Money(10.00m, Currency.Usd), total);
        Assert.Equal(new Money(-10.00m, Currency.Usd), -total);
    }

    [Fact]
    public void Mixing_currencies_is_refused()
    {
        Assert.Throws<InvalidOperationException>(() => new Money(1m, Currency.Eur) + new Money(1m, Currency.Usd));
        Assert.Throws<InvalidOperationException>(() => new Money(1m, Currency.Eur) - new Money(1m, Currency.Usd));
    }
}
