using JxFinance.Common.Settings;
using JxFinance.Domain.Investments;
using JxFinance.Domain.MonthCloses;
using JxFinance.Domain.Transactions;
using JxFinance.Endpoints.MonthCloses.Interfaces;
using JxFinance.Endpoints.MonthCloses.Shared;
using JxFinance.Endpoints.Reports.Shared;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.MonthCloses.Services;

[RegisterService<IMonthDriftService>(LifeTime.Scoped)]
public sealed class MonthDriftService(AppDbContext db, IInstanceSettingsStore settings) : IMonthDriftService
{
    public const int MaxDriftRows = 100;

    private sealed class ChangedRow
    {
        public Guid Id { get; set; }
        public MonthDriftRowKind Kind { get; set; }
        public FlowType? Type { get; set; }
        public DateOnly Date { get; set; }
        public DateOnly CountsFrom { get; set; }
        public DateOnly CountsUntil { get; set; }
        public string? Description { get; set; }
        public decimal Amount { get; set; }
        public Currency Currency { get; set; }
        public DateTimeOffset UpdatedAt { get; set; }
        public bool IsDeleted { get; set; }
    }

    private sealed record FigureKey(FlowType Type, Guid? CategoryId, string? SyntheticGroup);

    public async Task<MonthDrift> GetAsync(
        MonthClose close,
        DateWindow window,
        ReportSummaryResponse current,
        CancellationToken cancellationToken)
    {
        var snapshot = close.Snapshot;
        if (snapshot.ReportingCurrency != settings.Current.ReportingCurrency)
        {
            return new MonthDrift(true, snapshot.ReportingCurrency, null, [], [], 0);
        }

        var currentCount = await db.Transactions.Within(window).CountAsync(cancellationToken);
        var totals = new MonthDriftTotals(
            snapshot.TotalIncome,
            snapshot.TotalExpense,
            snapshot.Net,
            snapshot.TransactionCount,
            currentCount);

        var changes = Changes(close.ClosedAt, window.Start, window.ExclusiveEnd, snapshot.RowIds);
        var rowCount = await changes.CountAsync(cancellationToken);
        var rows = rowCount == 0
            ? []
            : await changes.OrderByDescending(r => r.UpdatedAt).Take(MaxDriftRows).ToListAsync(cancellationToken);
        var known = snapshot.RowIds.ToHashSet();

        return new MonthDrift(
            false,
            snapshot.ReportingCurrency,
            totals,
            CategoryDrift(snapshot, current),
            [.. rows.Select(row => new MonthDriftRow(
                row.Id,
                row.Kind,
                row.Type,
                row.IsDeleted ? MonthDriftChange.Deleted
                    : !known.Contains(row.Id) ? MonthDriftChange.Created
                    : !MonthCloseFigures.Reaches(row.CountsFrom, row.CountsUntil, window) ? MonthDriftChange.MovedOut
                    : MonthDriftChange.Edited,
                row.Date,
                row.Description,
                row.Amount,
                row.Currency,
                row.UpdatedAt))],
            rowCount);
    }

    public async Task<IReadOnlyList<MonthRowChange>> ChangedSinceAsync(
        DateTimeOffset since,
        DateOnly from,
        DateOnly to,
        IReadOnlyList<Guid> knownIds,
        CancellationToken cancellationToken) =>
        await Changes(since, from, to, knownIds)
            .Select(r => new MonthRowChange(r.Id, r.CountsFrom, r.CountsUntil, r.UpdatedAt))
            .ToListAsync(cancellationToken);

    private IQueryable<ChangedRow> Changes(DateTimeOffset since, DateOnly from, DateOnly to, IReadOnlyList<Guid> knownIds)
    {
        var knownTransactions = knownIds.Select(id => new TransactionId(id)).ToList();
        var knownEntries = knownIds.Select(id => new InvestmentTransactionId(id)).ToList();
        return db.Transactions
            .IgnoreQueryFilters(QueryFilters.SoftDeleteOnly)
            .Where(t => t.UpdatedAt > since
                && ((t.Date >= from && t.Date < to)
                    || (t.SpreadMonths != null && t.SpreadFrom < to && t.SpreadUntil >= from)
                    || knownTransactions.Contains(t.Id)))
            .Select(t => new ChangedRow
            {
                Id = (Guid)(object)t.Id,
                Kind = MonthDriftRowKind.Transaction,
                Type = t.Type,
                Date = t.Date,
                CountsFrom = t.SpreadFrom ?? t.Date,
                CountsUntil = t.SpreadUntil ?? t.Date,
                Description = t.Description,
                Amount = t.Amount.Amount,
                Currency = t.Amount.Currency,
                UpdatedAt = t.UpdatedAt,
                IsDeleted = t.IsDeleted,
            })
            .Concat(db.InvestmentTransactions
                .IgnoreQueryFilters(QueryFilters.SoftDeleteOnly)
                .Where(t => t.UpdatedAt > since && ((t.Date >= from && t.Date < to) || knownEntries.Contains(t.Id)))
                .Select(t => new ChangedRow
                {
                    Id = (Guid)(object)t.Id,
                    Kind = MonthDriftRowKind.InvestmentEntry,
                    Type = null,
                    Date = t.Date,
                    CountsFrom = t.Date,
                    CountsUntil = t.Date,
                    Description = t.Description,
                    Amount = t.CashAmount.Amount,
                    Currency = t.CashAmount.Currency,
                    UpdatedAt = t.UpdatedAt,
                    IsDeleted = t.IsDeleted,
                }));
    }

    private static List<MonthDriftCategory> CategoryDrift(MonthCloseSnapshot snapshot, ReportSummaryResponse current)
    {
        var closed = ByKey(snapshot.Income, snapshot.Expense);
        var latest = ByKey(current.IncomeByCategory.Select(MonthCloseFigures.Of), current.ExpenseByCategory.Select(MonthCloseFigures.Of));

        return [.. closed.Keys.Union(latest.Keys)
            .Select(key =>
            {
                var before = closed.GetValueOrDefault(key);
                var after = latest.GetValueOrDefault(key);
                return new MonthDriftCategory(
                    key.Type,
                    key.CategoryId,
                    Enum.TryParse<SyntheticCategoryGroup>(key.SyntheticGroup, out var group) ? group : null,
                    (after ?? before)!.Name,
                    Money.Round(before?.Amount ?? 0m),
                    Money.Round(after?.Amount ?? 0m));
            })
            .Where(entry => entry.ClosedAmount != entry.CurrentAmount)
            .OrderByDescending(entry => Math.Abs(entry.CurrentAmount - entry.ClosedAmount))];
    }

    private static Dictionary<FigureKey, MonthCloseFigure> ByKey(
        IEnumerable<MonthCloseFigure> income,
        IEnumerable<MonthCloseFigure> expense) =>
        income.Select(figure => (Type: FlowType.Income, Figure: figure))
            .Concat(expense.Select(figure => (Type: FlowType.Expense, Figure: figure)))
            .GroupBy(pair => new FigureKey(pair.Type, pair.Figure.CategoryId, pair.Figure.SyntheticGroup))
            .ToDictionary(group => group.Key, group => group.First().Figure with { Amount = group.Sum(pair => pair.Figure.Amount) });
}
