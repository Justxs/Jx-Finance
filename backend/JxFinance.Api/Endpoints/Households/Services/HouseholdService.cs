using JxFinance.Common.Sharing;
using JxFinance.Common.Trash;
using JxFinance.Domain.Households;
using JxFinance.Domain.Trash;
using JxFinance.Endpoints.Households.CreateHousehold;
using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.InviteMember;
using JxFinance.Endpoints.Households.Mappers;
using JxFinance.Endpoints.Households.Shared;
using JxFinance.Endpoints.Households.UpdateHousehold;
using JxFinance.Endpoints.Households.UpdateMemberRole;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Households.Services;

[RegisterService<IHouseholdService>(LifeTime.Scoped)]
public sealed class HouseholdService(
    AppDbContext db,
    ICurrentUser currentUser,
    IClock clock,
    IDeletionRecorder deletions) : IHouseholdService
{
    private static readonly DomainError MembershipNotFound = EntityLookup.NotFound("Membership not found.");

    private static readonly DomainError InvitationNotFound = EntityLookup.NotFound("Invitation not found.");

    private static readonly DomainError LastOwner = new(ErrorCodes.HouseholdLastOwner, "A household needs at least one owner.");

    public async Task<IReadOnlyList<HouseholdResponse>> GetAllAsync(CancellationToken cancellationToken)
    {
        var households = await db.Households.OrderBy(h => h.Name).ToListAsync(cancellationToken);

        return await ToResponsesAsync(households, cancellationToken);
    }

    public async Task<Result<HouseholdResponse>> GetByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        var found = await FindAsync(id, cancellationToken);
        if (!found.TryGetValue(out var household))
        {
            return found.Error;
        }

        return await ToResponseAsync(household, cancellationToken);
    }

    public async Task<Result<HouseholdResponse>> CreateAsync(
        CreateHouseholdRequest request,
        CancellationToken cancellationToken)
    {
        var household = request.ToEntity();
        db.Households.Add(household);
        db.HouseholdMemberships.Add(new HouseholdMembership
        {
            HouseholdId = household.Id,
            UserId = currentUser.Id,
            Role = HouseholdRole.Owner,
        });

        await db.SaveChangesAsync(cancellationToken);

        return await ToResponseAsync(household, cancellationToken);
    }

    public async Task<Result<HouseholdResponse>> UpdateAsync(
        UpdateHouseholdRequest request,
        CancellationToken cancellationToken)
    {
        var owned = await FindOwnedAsync(request.Id, cancellationToken);
        if (!owned.TryGetValue(out var household))
        {
            return owned.Error;
        }

        request.ApplyTo(household);
        await db.SaveChangesAsync(cancellationToken);

        return await ToResponseAsync(household, cancellationToken);
    }

    public async Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.LockAsync(id, cancellationToken);
        var owned = await FindOwnedAsync(id, cancellationToken);
        if (!owned.TryGetValue(out var household))
        {
            return owned.Error;
        }

        await RecordDeletionAsync(household, cancellationToken);
        await MakePersonalAsync(household.Id, null, cancellationToken);
        db.Households.Remove(household);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return id;
    }

    public async Task<Result<HouseholdResponse>> InviteAsync(
        InviteMemberRequest request,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.LockAsync(request.Id, cancellationToken);
        var owned = await FindOwnedAsync(request.Id, cancellationToken);
        if (!owned.TryGetValue(out var household))
        {
            return owned.Error;
        }

        var email = request.Email.Trim();
        var normalizedEmail = email.ToUpperInvariant();
        var isMember = await db.HouseholdMemberships
            .Where(m => m.HouseholdId == household.Id)
            .Join(db.Users, m => m.UserId, u => u.Id, (_, user) => user.NormalizedEmail)
            .AnyAsync(e => e == normalizedEmail, cancellationToken);
        if (isMember)
        {
            return new DomainError(ErrorCodes.ConflictDuplicate, "That address belongs to a member already.");
        }

        var isInvited = await db.HouseholdInvitations
            .AnyAsync(i => i.HouseholdId == household.Id && i.NormalizedEmail == normalizedEmail, cancellationToken);
        if (isInvited)
        {
            return new DomainError(ErrorCodes.ConflictDuplicate, "That address is invited already.");
        }

        db.HouseholdInvitations.Add(new HouseholdInvitation
        {
            HouseholdId = household.Id,
            Email = email,
            NormalizedEmail = normalizedEmail,
            Role = request.Role,
            InvitedByUserId = currentUser.Id,
        });
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return await ToResponseAsync(household, cancellationToken);
    }

    public async Task<Result<HouseholdResponse>> WithdrawInvitationAsync(
        Guid householdId,
        Guid invitationId,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.LockAsync(householdId, cancellationToken);
        var owned = await FindOwnedAsync(householdId, cancellationToken);
        if (!owned.TryGetValue(out var household))
        {
            return owned.Error;
        }

        var id = new HouseholdInvitationId(invitationId);
        if (await db.HouseholdInvitations.FirstOrDefaultAsync(i => i.Id == id && i.HouseholdId == household.Id, cancellationToken)
            is not { } invitation)
        {
            return InvitationNotFound;
        }

        db.HouseholdInvitations.Remove(invitation);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return await ToResponseAsync(household, cancellationToken);
    }

    public async Task<Result<HouseholdResponse>> UpdateMemberRoleAsync(
        UpdateMemberRoleRequest request,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.LockAsync(request.Id, cancellationToken);
        var owned = await FindOwnedAsync(request.Id, cancellationToken);
        if (!owned.TryGetValue(out var household))
        {
            return owned.Error;
        }

        if (await FindMemberAsync(household.Id, request.UserId, cancellationToken) is not { } membership)
        {
            return MembershipNotFound;
        }

        if (membership.Role == HouseholdRole.Owner
            && request.Role != HouseholdRole.Owner
            && !await HasAnotherOwnerAsync(household.Id, membership.UserId, cancellationToken))
        {
            return LastOwner;
        }

        membership.Role = request.Role;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return await ToResponseAsync(household, cancellationToken);
    }

    public async Task<Result<HouseholdResponse>> RemoveMemberAsync(
        Guid householdId,
        Guid userId,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.LockAsync(householdId, cancellationToken);
        var owned = await FindOwnedAsync(householdId, cancellationToken);
        if (!owned.TryGetValue(out var household))
        {
            return owned.Error;
        }

        if (await FindMemberAsync(household.Id, userId, cancellationToken) is not { } membership)
        {
            return MembershipNotFound;
        }

        var removed = await RemoveAsync(membership, cancellationToken);
        if (removed.IsFailure)
        {
            return removed.Error;
        }

        await transaction.CommitAsync(cancellationToken);

        return await ToResponseAsync(household, cancellationToken);
    }

    public async Task<Result<Guid>> LeaveAsync(Guid householdId, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.LockAsync(householdId, cancellationToken);
        var found = await FindAsync(householdId, cancellationToken);
        if (!found.TryGetValue(out var household))
        {
            return found.Error;
        }

        if (await FindMemberAsync(household.Id, currentUser.Id, cancellationToken) is not { } membership)
        {
            return MembershipNotFound;
        }

        var removed = await RemoveAsync(membership, cancellationToken);
        if (removed.IsFailure)
        {
            return removed.Error;
        }

        await transaction.CommitAsync(cancellationToken);

        return householdId;
    }

    private async Task<Result> RemoveAsync(HouseholdMembership membership, CancellationToken cancellationToken)
    {
        if (membership.Role == HouseholdRole.Owner
            && !await HasAnotherOwnerAsync(membership.HouseholdId, membership.UserId, cancellationToken))
        {
            return LastOwner;
        }

        await MakePersonalAsync(membership.HouseholdId, membership.UserId, cancellationToken);
        db.HouseholdMemberships.Remove(membership);
        await db.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    private async Task RecordDeletionAsync(Household household, CancellationToken cancellationToken)
    {
        var householdId = household.Id;
        var shared = new List<(ShareableSet Set, IReadOnlyList<SharedRow> Rows)>();
        foreach (var set in ShareableSet.All)
        {
            shared.Add((set, await set.InHouseholdAsync(db, householdId, cancellationToken)));
        }

        var entry = deletions.Record(
            TrashKind.Household,
            householdId.Value,
            TrashLabel.Counted(
                household.Name,
                [.. shared.Select(s => (s.Rows.Count(r => !r.IsDeleted), s.Set.One, s.Set.Many))]));
        foreach (var (set, rows) in shared)
        {
            entry.Remember(set.ShareKind, rows.Select(r => r.Id));
        }
    }

    private async Task MakePersonalAsync(HouseholdId householdId, Guid? ownerId, CancellationToken cancellationToken)
    {
        var now = clock.UtcNow;
        foreach (var set in ShareableSet.All)
        {
            await set.MakePersonalAsync(db, householdId, ownerId, now, cancellationToken);
        }
    }

    private Task<Result<Household>> FindAsync(Guid id, CancellationToken cancellationToken)
    {
        var householdId = new HouseholdId(id);
        return db.Households.FindOrNotFoundAsync(h => h.Id == householdId, EntityLookup.NotFound("Household not found."), cancellationToken);
    }

    private async Task<Result<Household>> FindOwnedAsync(Guid id, CancellationToken cancellationToken)
    {
        var found = await FindAsync(id, cancellationToken);
        if (found.TryGetValue(out var household) && !await IsOwnerAsync(household.Id, cancellationToken))
        {
            return new DomainError(ErrorCodes.AccessForbidden, "Only a household owner can do this.");
        }

        return found;
    }

    private Task<HouseholdMembership?> FindMemberAsync(
        HouseholdId householdId,
        Guid userId,
        CancellationToken cancellationToken) =>
        db.HouseholdMemberships.FirstOrDefaultAsync(m => m.HouseholdId == householdId && m.UserId == userId, cancellationToken);

    private Task<bool> IsOwnerAsync(HouseholdId householdId, CancellationToken cancellationToken) =>
        db.HouseholdMemberships.AnyAsync(
            m => m.HouseholdId == householdId && m.UserId == currentUser.Id && m.Role == HouseholdRole.Owner,
            cancellationToken);

    private Task<bool> HasAnotherOwnerAsync(
        HouseholdId householdId,
        Guid excludingUserId,
        CancellationToken cancellationToken) =>
        db.HouseholdMemberships.AnyAsync(
            m => m.HouseholdId == householdId && m.UserId != excludingUserId && m.Role == HouseholdRole.Owner,
            cancellationToken);

    private async Task<HouseholdResponse> ToResponseAsync(Household household, CancellationToken cancellationToken) =>
        (await ToResponsesAsync([household], cancellationToken))[0];

    private async Task<List<HouseholdResponse>> ToResponsesAsync(
        List<Household> households,
        CancellationToken cancellationToken)
    {
        if (households.Count == 0)
        {
            return [];
        }

        var ids = households.Select(h => h.Id).ToList();
        var rows = await db.HouseholdMemberships
            .Where(m => ids.Contains(m.HouseholdId))
            .AsNoTracking()
            .LeftJoin(db.Users, m => m.UserId, u => u.Id, (membership, user) => new { Membership = membership, Email = user == null ? null : user.Email, DisplayName = user == null ? null : user.DisplayName })
            .ToListAsync(cancellationToken);

        var byHousehold = rows
            .GroupBy(row => row.Membership.HouseholdId)
            .ToDictionary(group => group.Key, group => group.ToList());
        var owned = rows
            .Where(row => row.Membership.UserId == currentUser.Id && row.Membership.Role == HouseholdRole.Owner)
            .Select(row => row.Membership.HouseholdId)
            .ToList();
        var invitations = (await db.HouseholdInvitations
            .Where(i => owned.Contains(i.HouseholdId))
            .OrderBy(i => i.CreatedAt)
            .AsNoTracking()
            .ToListAsync(cancellationToken))
            .ToLookup(i => i.HouseholdId);

        return [.. households
            .Select(household =>
            {
                var members = byHousehold.GetValueOrDefault(household.Id, []);
                var myRole = members
                    .Find(row => row.Membership.UserId == currentUser.Id)?
                    .Membership.Role ?? HouseholdRole.Member;
                return household.ToResponse(
                    myRole,
                    [.. members.Select(row => row.Membership.ToResponse(row.Email, row.DisplayName))],
                    [.. invitations[household.Id].Select(i => i.ToResponse())]);
            })];
    }
}
