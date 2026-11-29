using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.Interfaces;

public interface IHouseholdInvitationService
{
    Task<IReadOnlyList<ReceivedInvitationResponse>> GetMineAsync(CancellationToken cancellationToken);

    Task<Result<HouseholdResponse>> AcceptAsync(Guid invitationId, CancellationToken cancellationToken);

    Task<Result> DeclineAsync(Guid invitationId, CancellationToken cancellationToken);
}
