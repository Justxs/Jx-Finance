using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.Interfaces;

public interface ISettleUpService
{
    Task<Result<SettleUpResponse>> GetBalancesAsync(Guid householdId, CancellationToken cancellationToken);

    Task<IReadOnlyList<Money>> GetMyOpenBalancesAsync(CancellationToken cancellationToken);
}
