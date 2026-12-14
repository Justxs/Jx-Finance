using JxFinance.Domain.MonthCloses;
using JxFinance.Endpoints.Reports.Shared;

namespace JxFinance.Endpoints.MonthCloses.Services;

internal static class MonthCloseFigures
{
    public static MonthCloseFigure Of(CategoryBreakdownItem item) =>
        new(item.CategoryId, item.SyntheticGroup?.ToString(), item.CategoryName, item.Amount);

    public static bool Reaches(DateOnly countsFrom, DateOnly countsUntil, DateWindow window) =>
        countsUntil >= window.Start && countsFrom < window.ExclusiveEnd;
}
