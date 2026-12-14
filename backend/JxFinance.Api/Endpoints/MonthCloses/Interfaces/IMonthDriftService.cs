using JxFinance.Domain.MonthCloses;
using JxFinance.Endpoints.MonthCloses.Shared;
using JxFinance.Endpoints.Reports.Shared;

namespace JxFinance.Endpoints.MonthCloses.Interfaces;

public interface IMonthDriftService
{
    Task<MonthDrift> GetAsync(
        MonthClose close,
        DateWindow window,
        ReportSummaryResponse current,
        CancellationToken cancellationToken);

    Task<IReadOnlyList<MonthRowChange>> ChangedSinceAsync(
        DateTimeOffset since,
        DateOnly from,
        DateOnly to,
        IReadOnlyList<Guid> knownIds,
        CancellationToken cancellationToken);
}
