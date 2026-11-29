using JxFinance.Domain.Households;
using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Households.Services;

[RegisterService<IHouseholdInvitationService>(LifeTime.Scoped)]
public sealed class HouseholdInvitationService(
    AppDbContext db,
    ICurrentUser currentUser,
    IHouseholdService householdService) : IHouseholdInvitationService
{
    private static readonly DomainError InvitationNotFound = EntityLookup.NotFound("Invitation not found.");

    public async Task<IReadOnlyList<ReceivedInvitationResponse>> GetMineAsync(CancellationToken cancellationToken) =>
        await Received()
            .OrderBy(row => row.Invitation.CreatedAt)
            .Join(db.Users, row => row.Invitation.InvitedByUserId, u => u.Id, (row, inviter) => new ReceivedInvitationResponse(
                row.Invitation.Id.Value,
                row.Invitation.HouseholdId.Value,
                row.HouseholdName,
                inviter.DisplayName != "" ? inviter.DisplayName : inviter.Email ?? "",
                row.Invitation.Role,
                row.Invitation.CreatedAt))
            .ToListAsync(cancellationToken);

    public async Task<Result<HouseholdResponse>> AcceptAsync(Guid invitationId, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (await FindLockedAsync(invitationId, cancellationToken) is not { } invitation)
        {
            return InvitationNotFound;
        }

        var isMember = await db.HouseholdMemberships
            .AnyAsync(m => m.HouseholdId == invitation.HouseholdId && m.UserId == currentUser.Id, cancellationToken);
        if (!isMember)
        {
            db.HouseholdMemberships.Add(new HouseholdMembership
            {
                HouseholdId = invitation.HouseholdId,
                UserId = currentUser.Id,
                Role = invitation.Role,
            });
        }

        db.HouseholdInvitations.Remove(invitation);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return await householdService.GetByIdAsync(invitation.HouseholdId.Value, cancellationToken);
    }

    public async Task<Result> DeclineAsync(Guid invitationId, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (await FindLockedAsync(invitationId, cancellationToken) is not { } invitation)
        {
            return InvitationNotFound;
        }

        db.HouseholdInvitations.Remove(invitation);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Result.Success();
    }

    private async Task<HouseholdInvitation?> FindLockedAsync(Guid invitationId, CancellationToken cancellationToken)
    {
        var id = new HouseholdInvitationId(invitationId);
        if (await Received().Select(row => row.Invitation).FirstOrDefaultAsync(i => i.Id == id, cancellationToken)
            is not { } invitation)
        {
            return null;
        }

        await db.Database.LockAsync(invitation.HouseholdId.Value, cancellationToken);
        return await Received().AnyAsync(row => row.Invitation.Id == id, cancellationToken) ? invitation : null;
    }

    private IQueryable<ReceivedRow> Received() =>
        db.HouseholdInvitations
            .Where(i => db.Users.Any(u => u.Id == currentUser.Id && u.NormalizedEmail == i.NormalizedEmail))
            .Join(
                db.Households.IgnoreQueryFilters(QueryFilters.OwnerOnly),
                i => i.HouseholdId,
                h => h.Id,
                (invitation, household) => new ReceivedRow { Invitation = invitation, HouseholdName = household.Name });

    private sealed class ReceivedRow
    {
        public required HouseholdInvitation Invitation { get; init; }
        public required string HouseholdName { get; init; }
    }
}
