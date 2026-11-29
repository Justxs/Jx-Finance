using JxFinance.Endpoints.Households.CreateHousehold;
using JxFinance.Endpoints.Households.InviteMember;
using JxFinance.Endpoints.Households.Shared;
using JxFinance.Endpoints.Households.UpdateHousehold;
using JxFinance.Endpoints.Households.UpdateMemberRole;

namespace JxFinance.Endpoints.Households.Interfaces;

public interface IHouseholdService
{
    Task<IReadOnlyList<HouseholdResponse>> GetAllAsync(CancellationToken cancellationToken);

    Task<Result<HouseholdResponse>> GetByIdAsync(Guid id, CancellationToken cancellationToken);

    Task<Result<HouseholdResponse>> CreateAsync(CreateHouseholdRequest request, CancellationToken cancellationToken);

    Task<Result<HouseholdResponse>> UpdateAsync(UpdateHouseholdRequest request, CancellationToken cancellationToken);

    Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken cancellationToken);

    Task<Result<HouseholdResponse>> InviteAsync(InviteMemberRequest request, CancellationToken cancellationToken);

    Task<Result<HouseholdResponse>> WithdrawInvitationAsync(
        Guid householdId,
        Guid invitationId,
        CancellationToken cancellationToken);

    Task<Result<HouseholdResponse>> UpdateMemberRoleAsync(
        UpdateMemberRoleRequest request,
        CancellationToken cancellationToken);

    Task<Result<HouseholdResponse>> RemoveMemberAsync(
        Guid householdId,
        Guid userId,
        CancellationToken cancellationToken);

    Task<Result<Guid>> LeaveAsync(Guid householdId, CancellationToken cancellationToken);
}
