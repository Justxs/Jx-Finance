namespace JxFinance.Domain.ExchangeRates;

public sealed class RateHistory
{
    private sealed record Quotes(DateOnly Date, DateOnly? SyncedAsOf, Dictionary<Currency, (DateOnly Date, decimal Rate)> Rates);

    private readonly List<Quotes> tables = [];

    public RateHistory(IEnumerable<ExchangeRate> synced, IEnumerable<ManualExchangeRate> manual)
    {
        var quotes = synced.Select(r => (r.Date, r.Currency, r.Rate, Manual: false))
            .Concat(manual.Select(r => (r.Date, r.Currency, r.Rate, Manual: true)))
            .GroupBy(q => q.Date)
            .OrderBy(g => g.Key);

        var newest = new Dictionary<Currency, (DateOnly Date, decimal Rate)>();
        DateOnly? syncedAsOf = null;
        foreach (var day in quotes)
        {
            foreach (var quote in day.OrderBy(q => q.Manual))
            {
                newest[quote.Currency] = (day.Key, quote.Rate);
            }

            if (day.Any(q => !q.Manual))
            {
                syncedAsOf = day.Key;
            }

            tables.Add(new Quotes(day.Key, syncedAsOf, newest.ToDictionary()));
        }
    }

    public RateTable OnOrBefore(DateOnly date)
    {
        var (low, high) = (0, tables.Count - 1);
        Quotes? found = null;
        while (low <= high)
        {
            var middle = (low + high) / 2;
            if (tables[middle].Date <= date)
            {
                found = tables[middle];
                low = middle + 1;
            }
            else
            {
                high = middle - 1;
            }
        }

        if (found is null)
        {
            return RateTable.Empty;
        }

        var current = found.Rates
            .Where(p => date.DayNumber - p.Value.Date.DayNumber <= RateTable.MaxGapDays)
            .ToDictionary(p => p.Key, p => p.Value.Rate);
        return new RateTable(found.Date, current) { SyncedAsOf = found.SyncedAsOf };
    }
}
