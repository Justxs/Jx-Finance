using JxFinance.Common.Trash;
using JxFinance.Domain.Trash;

namespace JxFinance.Common.Sharing;

public static class OwnerCheck
{
    public static DomainError? Require(OwnableEntity entity, Guid callerId, string forbidden) =>
        entity.UserId == callerId ? null : new DomainError(ErrorCodes.AccessForbidden, forbidden);

    public static Task<DomainError?> DeletionAsync(
        OwnableEntity entity,
        Guid callerId,
        IDeletionRecorder deletions,
        TrashKind kind,
        Guid id,
        string name,
        string forbidden)
    {
        if (Require(entity, callerId, forbidden) is { } error)
        {
            return Task.FromResult<DomainError?>(error);
        }

        deletions.Record(kind, id, name);
        return Task.FromResult<DomainError?>(null);
    }
}
