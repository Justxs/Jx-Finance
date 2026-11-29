namespace JxFinance.Domain.ExchangeRates;

public sealed class ManualExchangeRate
{
    public DateOnly Date { get; set; }
    public Currency Currency { get; set; }
    public decimal Rate { get; set; }
}
