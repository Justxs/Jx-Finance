using JxFinance.Common.ExchangeRates;
using JxFinance.Domain.Accounts;
using JxFinance.Domain.Investments;
using JxFinance.Endpoints.Investments.GetPortfolio;
using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Mappers;
using JxFinance.Endpoints.Investments.Shared;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Investments.Services;

[RegisterService<IPortfolioService>(LifeTime.Scoped)]
public sealed class PortfolioService(AppDbContext db, IExchangeRateService rates, IClock clock) : IPortfolioService
{
    public async Task<PortfolioResponse> GetPortfolioAsync(GetPortfolioRequest request, CancellationToken cancellationToken)
    {
        var query = db.InvestmentTransactions.AsQueryable();
        if (request.AccountId is { } accountId)
        {
            var typedAccountId = new AccountId(accountId);
            query = query.Where(t => t.AccountId == typedAccountId);
        }

        var transactions = await query.AsNoTracking().ToListAsync(cancellationToken);
        var securities = await db.Securities.AsNoTracking().ToDictionaryAsync(s => s.Id, cancellationToken);
        var latest = await rates.GetLatestAsync(cancellationToken);
        var reporting = rates.ReportingCurrency;

        var holdings = new List<HoldingResponse>();
        var years = new SortedDictionary<int, YearTotals>(Comparer<int>.Create((a, b) => b.CompareTo(a)));
        var (marketValue, costBasis) = (0m, 0m);
        var isComplete = true;

        YearTotals Year(DateOnly date) => years.TryGetValue(date.Year, out var totals) ? totals : years[date.Year] = new YearTotals();

        foreach (var transaction in transactions.Where(t => t.Type != InvestmentTransactionType.Split))
        {
            var totals = Year(transaction.Date);
            switch (transaction.Type)
            {
                case InvestmentTransactionType.Dividend:
                    totals.Dividends += transaction.ReportingAmount;
                    break;
                case InvestmentTransactionType.WithholdingTax:
                    totals.WithholdingTax -= transaction.ReportingAmount;
                    break;
                case InvestmentTransactionType.Interest:
                    totals.Interest += transaction.ReportingAmount;
                    break;
                case InvestmentTransactionType.Fee:
                    totals.Fees -= transaction.ReportingAmount;
                    break;
                default:
                    break;
            }
        }

        var foreignDividends = transactions
            .Where(t => t is { Type: InvestmentTransactionType.Dividend, SecurityId: { } id }
                && t.CashAmount.Currency != securities[id].Currency)
            .ToList();
        var dividendRates = foreignDividends.Count == 0
            ? null
            : await rates.GetHistoryAsync(foreignDividends.Min(t => t.Date), foreignDividends.Max(t => t.Date), cancellationToken);

        decimal? InSecurityCurrency(InvestmentTransaction dividend)
        {
            var currency = securities[dividend.SecurityId!.Value].Currency;
            return dividend.CashAmount.Currency == currency
                ? dividend.CashAmount.Amount
                : dividendRates!.OnOrBefore(dividend.Date).Convert(dividend.CashAmount.Amount, dividend.CashAmount.Currency, currency);
        }

        foreach (var account in transactions.Where(t => t.SecurityId is not null).GroupBy(t => t.AccountId))
        {
            var dividends = new Dictionary<SecurityId, decimal>();
            foreach (var dividend in account.Where(t => t.Type == InvestmentTransactionType.Dividend))
            {
                var amount = InSecurityCurrency(dividend);
                isComplete &= amount is not null;
                dividends[dividend.SecurityId!.Value] = dividends.GetValueOrDefault(dividend.SecurityId!.Value) + (amount ?? 0m);
            }

            foreach (var position in Portfolio.Positions(account).Values)
            {
                foreach (var sale in position.Sales)
                {
                    Year(sale.Date).RealizedGain += sale.ReportingGain;
                }

                var realized = position.Sales.Sum(s => s.Gain);
                var received = dividends.GetValueOrDefault(position.SecurityId);
                if (position.Quantity == 0m && realized == 0m && received == 0m)
                {
                    continue;
                }

                var security = securities[position.SecurityId];
                var (value, valueReporting, _) = position.Value(security.LastPrice, security.Currency, latest, reporting);
                isComplete &= !position.IsOversold;
                if (position.Quantity != 0m)
                {
                    isComplete &= valueReporting is not null;
                    marketValue += valueReporting ?? 0m;
                    costBasis += valueReporting is null ? 0m : Money.Round(position.ReportingCostBasis);
                }

                holdings.Add(position.ToHoldingResponse(account.Key, security, value, valueReporting, realized, received));
            }
        }

        var open = holdings.Where(h => h.Quantity != 0m && h.MarketValueReporting is not null).ToList();
        List<(DateOnly Date, decimal Amount)> flows =
        [
            .. transactions.Where(t => t.Type != InvestmentTransactionType.Split).Select(t => (t.Date, t.ReportingAmount)),
            (clock.Today, marketValue),
        ];

        return new PortfolioResponse(
            reporting,
            marketValue,
            costBasis,
            marketValue - costBasis,
            years.Values.Sum(y => y.RealizedGain),
            years.Values.Sum(y => y.Dividends),
            years.Values.Sum(y => y.WithholdingTax),
            years.Values.Sum(y => y.Fees),
            isComplete,
            [.. holdings
                .OrderByDescending(h => h.MarketValueReporting ?? 0m)
                .ThenBy(h => h.Security.Symbol, StringComparer.Ordinal)],
            [.. years.Select(y => new PortfolioYear(
                y.Key,
                y.Value.Dividends,
                y.Value.WithholdingTax,
                y.Value.Interest,
                y.Value.Fees,
                y.Value.RealizedGain))])
        {
            AnnualizedReturn = isComplete ? MoneyWeightedReturn.Annualized(flows) : null,
            ByType = Slices(open, h => AllocationBucket.Of(h.Security.Type)),
            ByCurrency = Slices(open, h => AllocationBucket.Of(h.Security.Currency)),
        };
    }

    private static List<PortfolioSlice> Slices(IEnumerable<HoldingResponse> holdings, Func<HoldingResponse, string> key) =>
        [.. holdings
            .GroupBy(key)
            .Select(group => new PortfolioSlice(group.Key, group.Sum(h => h.MarketValueReporting ?? 0m)))
            .OrderByDescending(slice => slice.MarketValue)];

    private sealed class YearTotals
    {
        public decimal Dividends { get; set; }
        public decimal WithholdingTax { get; set; }
        public decimal Interest { get; set; }
        public decimal Fees { get; set; }
        public decimal RealizedGain { get; set; }
    }
}
