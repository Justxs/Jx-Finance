using JxFinance.Endpoints.MonthCloses.Shared;

namespace JxFinance.Endpoints.MonthCloses.Interfaces;

public interface IMonthChecklistService
{
    Task<MonthChecklist> GetAsync(DateWindow window, CancellationToken cancellationToken);
}
