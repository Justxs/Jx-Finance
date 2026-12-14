using JxFinance.Endpoints.Households.CreateSettlement;
using JxFinance.Endpoints.Households.GetSettlements;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.Interfaces;

public interface ISettlementService
{
    Task<Result<PagedResponse<HouseholdSettlementResponse>>> GetSettlementsAsync(
        GetSettlementsRequest request,
        CancellationToken cancellationToken);

    Task<Result<HouseholdSettlementResponse>> CreateSettlementAsync(
        CreateSettlementRequest request,
        CancellationToken cancellationToken);

    Task<Result<Guid>> DeleteSettlementAsync(Guid householdId, Guid settlementId, CancellationToken cancellationToken);
}
