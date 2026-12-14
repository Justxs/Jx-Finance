using JxFinance.Common.SettleUp;
using JxFinance.Endpoints.Contacts.Interfaces;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Contacts.Services;

[RegisterService<IContactBalanceService>(LifeTime.Scoped)]
public sealed class ContactBalanceService(AppDbContext db) : IContactBalanceService
{
    public async Task<IReadOnlyDictionary<(Guid ContactId, Currency Currency), decimal>> GetBalancesAsync(CancellationToken cancellationToken)
    {
        var splits = await db.ContactSplits
            .AsNoTracking()
            .Select(s => new { s.Id, s.TransactionId, s.Amount.Currency })
            .ToListAsync(cancellationToken);
        var counted = await SplitRules.CountedAsync(db, splits.Select(s => s.TransactionId), cancellationToken);
        var currencies = splits.Where(s => counted.Contains(s.TransactionId)).ToDictionary(s => s.Id, s => s.Currency);
        var splitIds = currencies.Keys.ToList();
        var shares = await db.ContactSplitShares
            .Where(s => splitIds.Contains(s.ContactSplitId))
            .Select(s => new { s.ContactSplitId, s.ContactId, s.Amount })
            .ToListAsync(cancellationToken);
        var payments = await db.ContactPayments
            .AsNoTracking()
            .Select(p => new { p.ContactId, p.Direction, p.Amount })
            .ToListAsync(cancellationToken);

        return ContactBalances.Of(
            shares.Select(s => new ContactShareEntry(s.ContactId.Value, currencies[s.ContactSplitId], s.Amount)),
            payments.Select(p => new ContactPaymentEntry(p.ContactId.Value, p.Direction, p.Amount.Currency, p.Amount.Amount)));
    }

    public async Task<IReadOnlyList<Money>> GetOpenBalancesAsync(CancellationToken cancellationToken)
    {
        var known = (await db.Contacts.Select(c => c.Id).ToListAsync(cancellationToken)).Select(id => id.Value).ToHashSet();
        return
        [
            .. (await GetBalancesAsync(cancellationToken))
                .Where(b => known.Contains(b.Key.ContactId))
                .Select(b => new Money(b.Value, b.Key.Currency)),
        ];
    }
}
