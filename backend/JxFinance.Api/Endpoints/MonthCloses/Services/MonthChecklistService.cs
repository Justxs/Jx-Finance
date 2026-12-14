using JxFinance.Domain.Transactions;
using JxFinance.Endpoints.Accounts.Interfaces;
using JxFinance.Endpoints.MonthCloses.Interfaces;
using JxFinance.Endpoints.MonthCloses.Shared;
using JxFinance.Endpoints.Transactions.GetTransactionsSummary;
using JxFinance.Endpoints.Transactions.Interfaces;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.MonthCloses.Services;

[RegisterService<IMonthChecklistService>(LifeTime.Scoped)]
public sealed class MonthChecklistService(
    AppDbContext db,
    ITransactionQueryService transactions,
    IReconciliationService reconciliations) : IMonthChecklistService
{
    public async Task<MonthChecklist> GetAsync(DateWindow window, CancellationToken cancellationToken)
    {
        var uncategorized = await transactions.GetSummaryAsync(
            new GetTransactionsSummaryRequest { DateFrom = window.Start, DateTo = window.InclusiveEnd, Uncategorized = true },
            cancellationToken);

        var duplicates = await transactions.GetSummaryAsync(
            new GetTransactionsSummaryRequest { DateFrom = window.Start, DateTo = window.InclusiveEnd, Duplicates = true },
            cancellationToken);

        var unusual = (await transactions.GetSummaryAsync(
            new GetTransactionsSummaryRequest { DateFrom = window.Start, DateTo = window.InclusiveEnd, Unusual = true },
            cancellationToken)).Count;
        var lastDay = window.InclusiveEnd;
        var recurring = await db.RecurringBills.CountAsync(b => b.IsActive && b.NextDueDate <= lastDay, cancellationToken);

        return new MonthChecklist(uncategorized.Count, recurring, unusual, duplicates.Count, await AccountCoverageAsync(window.InclusiveEnd, cancellationToken));
    }

    private async Task<IReadOnlyList<MonthAccountCoverage>> AccountCoverageAsync(DateOnly monthEnd, CancellationToken cancellationToken)
    {
        var reconciled = await reconciliations.CoverageAsync(monthEnd, cancellationToken);
        var imports = await db.Transactions
            .Where(t => t.Source == TransactionSource.Imported)
            .GroupBy(t => t.AccountId)
            .Select(g => new { AccountId = g.Key, Latest = g.Max(t => t.Date) })
            .Join(db.Accounts, l => l.AccountId, a => a.Id, (l, a) => new { a.Id, a.Name, a.StartingBalance.Currency, l.Latest })
            .ToListAsync(cancellationToken);
        var imported = imports.ToDictionary(i => i.Id.Value, i => i.Latest);

        return [.. reconciled
            .Select(r => (r.AccountId, r.AccountName, Currency: r.AccountCurrency))
            .Concat(imports.Select(i => (AccountId: i.Id.Value, AccountName: i.Name, i.Currency)))
            .DistinctBy(a => a.AccountId)
            .OrderBy(a => a.AccountName, StringComparer.CurrentCultureIgnoreCase)
            .Select(a =>
            {
                var check = reconciled.FirstOrDefault(r => r.AccountId == a.AccountId && r.Currency == a.Currency);
                var latestImport = imported.TryGetValue(a.AccountId, out var latest) ? latest : (DateOnly?)null;
                var state = MonthAccountCoverage.StateOf(monthEnd, check?.Difference, latestImport);
                var date = state switch
                {
                    MonthAccountState.Reconciled or MonthAccountState.Differs => check?.Date,
                    MonthAccountState.Imported => latestImport,
                    _ => new[] { latestImport, check?.Date }.Max(),
                };
                var others = reconciled
                    .Where(r => r.AccountId == a.AccountId && r.Currency != a.Currency)
                    .OrderBy(r => r.Currency.ToString(), StringComparer.Ordinal)
                    .Select(r => new MonthCurrencyCoverage(r.Currency, MonthAccountCoverage.StateOf(monthEnd, r.Difference, null), r.Date, r.Difference))
                    .ToList();
                return new MonthAccountCoverage(a.AccountId, a.AccountName, state, date, check?.Difference, a.Currency, others);
            })];
    }
}
