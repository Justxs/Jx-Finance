using JxFinance.Common.InvestmentCashFlows;
using JxFinance.Common.Settings;
using JxFinance.Common.SettleUp;
using JxFinance.Common.Spreads;
using JxFinance.Domain.MonthCloses;
using JxFinance.Endpoints.Budgets.Interfaces;
using JxFinance.Endpoints.MonthCloses.Interfaces;
using JxFinance.Endpoints.MonthCloses.Shared;
using JxFinance.Endpoints.NetWorth.Interfaces;
using JxFinance.Endpoints.Reports.Interfaces;
using JxFinance.Endpoints.Reports.Shared;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.MonthCloses.Services;

[RegisterService<IMonthCloseService>(LifeTime.Scoped)]
public sealed class MonthCloseService(
    AppDbContext db,
    ICurrentUser currentUser,
    IClock clock,
    IInstanceSettingsStore settings,
    IReportService reports,
    IBudgetService budgetService,
    INetWorthService netWorth,
    IInvestmentCashFlowService investmentCashFlows,
    IMonthChecklistService checklists,
    IMonthDriftService drifts) : IMonthCloseService
{
    private static readonly DomainError NotClosed = EntityLookup.NotFound("This month is not closed.");

    private static readonly DomainError NotEnded = new(
        ErrorCodes.MonthCloseNotEnded,
        "Only a month that has ended can be closed.");

    public async Task<Result<MonthCloseYearResponse>> GetYearAsync(int? year, CancellationToken cancellationToken)
    {
        var chosen = year ?? clock.Today.Year;
        if (!MonthKey.IsSupportedYear(chosen))
        {
            return MonthKey.Invalid;
        }

        var start = new DateOnly(chosen, 1, 1);
        var end = start.AddYears(1);
        var closes = await Scoped()
            .AsNoTracking()
            .Where(c => c.Month >= start && c.Month < end)
            .ToListAsync(cancellationToken);
        var changes = closes.Count == 0
            ? []
            : await drifts.ChangedSinceAsync(
                closes.Min(c => c.ClosedAt),
                start,
                end,
                [.. closes.SelectMany(c => c.Snapshot.RowIds)],
                cancellationToken);
        var reporting = settings.Current.ReportingCurrency;
        var span = new DateWindow(start, end);
        var totals = (await db.Transactions.DailyFlowsAsync(span, null, [], cancellationToken))
            .Concat(await investmentCashFlows.GetFlowsAsync(span, null, cancellationToken))
            .ToLookup(f => (DateWindow.MonthOf(f.Date).Start, f.Type), f => f.Amount);

        var months = Enumerable.Range(0, 12).Select(offset =>
        {
            var month = start.AddMonths(offset);
            var close = closes.FirstOrDefault(c => c.Month == month);
            var window = DateWindow.MonthOf(month);
            var changed = close is not null
                && (close.Snapshot.ReportingCurrency != reporting
                    || close.Snapshot.TotalIncome != totals[(month, FlowType.Income)].Sum()
                    || close.Snapshot.TotalExpense != totals[(month, FlowType.Expense)].Sum()
                    || changes.Any(r => r.UpdatedAt > close.ClosedAt
                        && (MonthCloseFigures.Reaches(r.CountsFrom, r.CountsUntil, window) || close.Snapshot.RowIds.Contains(r.Id))));
            return new MonthCloseMonthStatus(month, Status(month, close, changed), close?.ClosedAt);
        }).ToList();

        return new MonthCloseYearResponse(chosen, months);
    }

    public Task<Result<MonthReviewResponse>> GetMonthAsync(string month, CancellationToken cancellationToken) =>
        ForMonthAsync(month, async start => await ReviewAsync(start, cancellationToken));

    public Task<Result<MonthReviewResponse>> CloseAsync(string month, string? note, CancellationToken cancellationToken) =>
        ForMonthAsync(month, async start =>
        {
            if (!HasEnded(start))
            {
                return NotEnded;
            }

            await using var transaction = await db.Database.BeginLockedAsync(currentUser.Id, cancellationToken);
            var closedAt = clock.UtcNow;
            var snapshot = await SnapshotAsync(start, cancellationToken);
            var close = await Scoped().FirstOrDefaultAsync(c => c.Month == start, cancellationToken);
            if (close is null)
            {
                close = new MonthClose
                {
                    Month = start,
                    HouseholdId = currentUser.ActiveHouseholdId,
                    Snapshot = snapshot,
                };
                db.MonthCloses.Add(close);
            }
            else
            {
                close.Snapshot = snapshot;
            }

            close.ClosedAt = closedAt;
            if (note is not null)
            {
                close.Note = OptionalText.Normalize(note);
            }

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return await ReviewAsync(start, cancellationToken);
        });

    public Task<Result<MonthReviewResponse>> UpdateNoteAsync(string month, string? note, CancellationToken cancellationToken) =>
        ForMonthAsync(month, async start =>
        {
            if (await Scoped().FirstOrDefaultAsync(c => c.Month == start, cancellationToken) is not { } close)
            {
                return NotClosed;
            }

            close.Note = OptionalText.Normalize(note);
            await db.SaveChangesAsync(cancellationToken);
            return await ReviewAsync(start, cancellationToken);
        });

    public async Task<Result> ReopenAsync(string month, CancellationToken cancellationToken)
    {
        var parsed = MonthKey.Parse(month);
        if (!parsed.TryGetValue(out var start))
        {
            return parsed.Error;
        }

        await using var transaction = await db.Database.BeginLockedAsync(currentUser.Id, cancellationToken);
        await Scoped().Where(c => c.Month == start).ExecuteDeleteAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return Result.Success();
    }

    private static async Task<Result<MonthReviewResponse>> ForMonthAsync(
        string month,
        Func<DateOnly, Task<Result<MonthReviewResponse>>> action)
    {
        var parsed = MonthKey.Parse(month);
        return parsed.TryGetValue(out var start) ? await action(start) : parsed.Error;
    }

    private IQueryable<MonthClose> Scoped()
    {
        var householdId = currentUser.ActiveHouseholdId;
        return db.MonthCloses.Where(c => c.HouseholdId == householdId);
    }

    private bool HasEnded(DateOnly month) => DateWindow.MonthOf(month).InclusiveEnd < clock.Today;

    private MonthCloseStatus Status(DateOnly month, MonthClose? close, bool changed) =>
        close is null
            ? HasEnded(month) ? MonthCloseStatus.Open : MonthCloseStatus.NotEnded
            : changed ? MonthCloseStatus.ClosedChanged : MonthCloseStatus.Closed;

    private async Task<MonthReviewResponse> ReviewAsync(DateOnly start, CancellationToken cancellationToken)
    {
        var window = DateWindow.MonthOf(start);
        var figures = await reports.GetSummaryAsync(
            window.Start,
            window.InclusiveEnd,
            ReportComparisonMode.PreviousMonth,
            SpendingShare.Full,
            cancellationToken);
        var checklist = await checklists.GetAsync(window, cancellationToken);
        var budgets = await budgetService.GetMonthlyAsync(window.InclusiveEnd, cancellationToken);
        var history = (await netWorth.GetHistoryAsync(cancellationToken)).Items;

        var close = await Scoped().AsNoTracking().FirstOrDefaultAsync(c => c.Month == start, cancellationToken);
        var drift = close is null ? null : await drifts.GetAsync(close, window, figures, cancellationToken);
        var changed = drift is not null
            && (drift.CurrencyChanged
                || drift.RowCount > 0
                || drift.Categories.Count > 0
                || drift.Totals is { } totals && (totals.ClosedIncome != figures.TotalIncome
                    || totals.ClosedExpense != figures.TotalExpense
                    || totals.ClosedCount != totals.CurrentCount));

        return new MonthReviewResponse(
            start,
            window.InclusiveEnd,
            Status(start, close, changed),
            close?.ClosedAt,
            close?.Note,
            checklist,
            figures,
            budgets,
            history.LastOrDefault(i => i.Date < window.Start),
            history.LastOrDefault(i => i.Date <= window.InclusiveEnd),
            drift);
    }


    private async Task<MonthCloseSnapshot> SnapshotAsync(DateOnly start, CancellationToken cancellationToken)
    {
        var window = DateWindow.MonthOf(start);
        var summary = await reports.GetSummaryAsync(
            window.Start,
            window.InclusiveEnd,
            ReportComparisonMode.None,
            SpendingShare.Full,
            cancellationToken);
        var transactionIds = await db.Transactions
            .Within(window)
            .Select(t => t.Id.Value)
            .ToListAsync(cancellationToken);
        var spreadIds = (await db.Transactions.SlicesAsync(window, null, cancellationToken))
            .Select(slice => slice.Id.Value)
            .Except(transactionIds)
            .ToList();
        var entryIds = await db.InvestmentTransactions
            .Within(window)
            .Select(t => t.Id.Value)
            .ToListAsync(cancellationToken);

        return new MonthCloseSnapshot(
            settings.Current.ReportingCurrency,
            summary.TotalIncome,
            summary.TotalExpense,
            summary.Net,
            transactionIds.Count,
            [.. summary.IncomeByCategory.Select(MonthCloseFigures.Of)],
            [.. summary.ExpenseByCategory.Select(MonthCloseFigures.Of)],
            [.. transactionIds, .. spreadIds, .. entryIds]);
    }
}
