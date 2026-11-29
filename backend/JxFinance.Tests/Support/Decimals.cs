using System.Globalization;

namespace JxFinance.Tests.Support;

public static class Decimals
{
    public static decimal Of(string text) => decimal.Parse(text, NumberStyles.Number, CultureInfo.InvariantCulture);
}
