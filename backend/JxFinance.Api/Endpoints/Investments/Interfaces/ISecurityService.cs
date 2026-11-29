using JxFinance.Endpoints.Investments.GetSecurities;
using JxFinance.Endpoints.Investments.Shared;

namespace JxFinance.Endpoints.Investments.Interfaces;

public interface ISecurityService
{
    Task<IReadOnlyList<SecurityResponse>> GetSecuritiesAsync(GetSecuritiesRequest request, CancellationToken cancellationToken);

    Task<Result<SecurityResponse>> CreateSecurityAsync(
        SaveSecurityRequest request,
        bool isAdministrator,
        CancellationToken cancellationToken);

    Task<Result<SecurityResponse>> UpdateSecurityAsync(SaveSecurityRequest request, CancellationToken cancellationToken);
}
