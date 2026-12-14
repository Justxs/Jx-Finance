using JxFinance.Common.SettleUp;
using JxFinance.Common.Trash;
using JxFinance.Domain.Contacts;
using JxFinance.Domain.Households;
using JxFinance.Domain.Transactions;
using JxFinance.Domain.Trash;
using JxFinance.Endpoints.Contacts.CreateContactSplit;
using JxFinance.Endpoints.Contacts.Interfaces;
using JxFinance.Endpoints.Contacts.Shared;
using JxFinance.Endpoints.Contacts.UpdateContactSplit;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Contacts.Services;

[RegisterService<IContactSplitService>(LifeTime.Scoped)]
public sealed class ContactSplitService(AppDbContext db, ICurrentUser currentUser, IDeletionRecorder deletions) : IContactSplitService
{
    private static readonly DomainError SplitMissing = EntityLookup.NotFound("Split not found.");
    private static readonly DomainError UnknownContact = new(ErrorCodes.ReferenceNotFound, "Person not found.");
    private static readonly DomainError SharesMismatch =
        new(ErrorCodes.SettleUpSharesMismatch, "The amounts must add up to the expense.");

    private Guid Me => currentUser.Id;

    public async Task<Result<ContactSplitResponse>> CreateSplitAsync(
        CreateContactSplitRequest request,
        CancellationToken cancellationToken)
    {
        var transactionId = new TransactionId(request.TransactionId);
        await using var dbTransaction = await db.Database.BeginLockedAsync(request.TransactionId, cancellationToken);
        var splittable = await SplitRules.NewSplitAsync(db, Me, transactionId, cancellationToken);
        if (!splittable.TryGetValue(out var transaction))
        {
            return splittable.Error;
        }

        var split = new ContactSplit { TransactionId = transactionId };
        Copy(transaction, split);
        var shares = await SharesAsync(split, request, cancellationToken);
        if (!shares.TryGetValue(out var rows))
        {
            return shares.Error;
        }

        db.ContactSplits.Add(split);
        db.ContactSplitShares.AddRange(rows);
        if (await db.SaveOrConflictAsync(SplitRules.AlreadySplit, cancellationToken) is { } conflict)
        {
            return conflict;
        }

        await dbTransaction.CommitAsync(cancellationToken);
        return await ContactSplitMarks.OfAsync(db, split, cancellationToken);
    }

    public async Task<Result<ContactSplitResponse>> UpdateSplitAsync(
        UpdateContactSplitRequest request,
        CancellationToken cancellationToken)
    {
        var splitId = new ContactSplitId(request.Id);
        if (await db.ContactSplits.FirstOrDefaultAsync(s => s.Id == splitId, cancellationToken) is not { } split)
        {
            return SplitMissing;
        }

        var splittable = await SplitRules.SplittableAsync(db, Me, split.TransactionId, cancellationToken);
        if (!splittable.TryGetValue(out var transaction))
        {
            return splittable.Error;
        }

        Copy(transaction, split);
        var shares = await SharesAsync(split, request, cancellationToken);
        if (!shares.TryGetValue(out var wanted))
        {
            return shares.Error;
        }

        var stored = await db.ContactSplitShares.Where(s => s.ContactSplitId == split.Id).ToListAsync(cancellationToken);
        foreach (var share in stored.Where(s => wanted.TrueForAll(w => w.ContactId != s.ContactId)))
        {
            db.ContactSplitShares.Remove(share);
        }

        foreach (var share in wanted)
        {
            if (stored.Find(s => s.ContactId == share.ContactId) is { } kept)
            {
                kept.Weight = share.Weight;
                kept.Amount = share.Amount;
            }
            else
            {
                db.ContactSplitShares.Add(share);
            }
        }

        await db.SaveChangesAsync(cancellationToken);

        return await ContactSplitMarks.OfAsync(db, split, cancellationToken);
    }

    public async Task<Result<Guid>> DeleteSplitAsync(Guid id, CancellationToken cancellationToken)
    {
        var splitId = new ContactSplitId(id);
        if (await db.ContactSplits.FirstOrDefaultAsync(s => s.Id == splitId, cancellationToken) is not { } split)
        {
            return SplitMissing;
        }

        var shares = await db.ContactSplitShares.CountAsync(s => s.ContactSplitId == split.Id, cancellationToken);
        deletions.Record(TrashKind.ContactSplit, id, SettleUpText.Split(split.Description, split.Date, split.Amount, shares));
        db.ContactSplits.Remove(split);
        await db.SaveChangesAsync(cancellationToken);

        return id;
    }

    private static void Copy(Transaction transaction, ContactSplit split)
    {
        split.Date = transaction.Date;
        split.Description = TextLimit.Ellipsize(OptionalText.Normalize(transaction.Description), ContactSplit.DescriptionMaxLength);
        split.Amount = transaction.Amount;
    }

    private async Task<Result<List<ContactSplitShare>>> SharesAsync(
        ContactSplit split,
        IContactSplitInput input,
        CancellationToken cancellationToken)
    {
        var ids = input.Shares.Select(s => new ContactId(s.ContactId)).ToList();
        if (await db.Contacts.CountAsync(c => ids.Contains(c.Id), cancellationToken) != ids.Count)
        {
            return UnknownContact;
        }

        SharePart[] own = input.Own is { } part ? [new SharePart(part.Weight, part.Amount)] : [];
        var amounts = ShareAllocator.Allocate(
            split.Amount.Amount,
            input.Method,
            [.. own, .. input.Shares.Select(s => new SharePart(s.Weight, s.Amount))]);
        if (amounts is null)
        {
            return SharesMismatch;
        }

        var byWeight = input.Method == SplitMethod.Shares;
        split.Method = input.Method;
        split.OwnWeight = byWeight ? input.Own?.Weight : null;
        split.OwnAmount = input.Own is null ? null : amounts[0];

        return input.Shares
            .Select((share, index) => new ContactSplitShare
            {
                ContactSplitId = split.Id,
                ContactId = new ContactId(share.ContactId),
                Weight = byWeight ? share.Weight : null,
                Amount = amounts[index + own.Length],
            })
            .ToList();
    }
}
