using JxFinance.Common.Notifications;
using JxFinance.Domain.Accounts;
using JxFinance.Domain.Notifications;
using JxFinance.Domain.RecurringBills;
using JxFinance.Infrastructure.Auth;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Common.Unusual;

[RegisterService<IPriceRiseDetector>(LifeTime.Scoped)]
public sealed class PriceRiseDetector(AppDbContext db, IServiceScopeFactory scopes) : IPriceRiseDetector
{
    public async Task<IReadOnlyList<PriceRise>> FindAsync(IReadOnlyList<BankCharge> charges, CancellationToken cancellationToken)
    {
        var accountIds = charges.Select(charge => charge.AccountId).Distinct().ToList();
        if (accountIds.Count == 0)
        {
            return [];
        }

        var bills = await (
                from b in db.RecurringBills.IgnoreQueryFilters(QueryFilters.OwnerOnly).AsNoTracking()
                join a in db.Accounts.IgnoreQueryFilters(QueryFilters.OwnerOnly) on b.AccountId equals (AccountId?)a.Id
                where b.IsActive && b.Shape == RecurringBillShape.Expense && accountIds.Contains(a.Id)
                select new { Bill = b, a.StartingBalance.Currency })
            .ToListAsync(cancellationToken);
        var matched = charges
            .SelectMany(charge => bills
                .Select(b => (charge, b.Bill, Target: BillMatchTarget.Of(b.Bill, b.Currency)))
                .Where(m => PriceRiseMatcher.Matches(m.Target, charge)))
            .ToList();
        if (matched.Count == 0)
        {
            return [];
        }

        var history = await PriceRiseMatcher.LoadChargesAsync(
            db.Transactions.IgnoreQueryFilters(QueryFilters.OwnerOnly),
            [.. matched.Select(m => m.charge.AccountId).Distinct()],
            [.. matched.SelectMany(m => m.Target.Keys).Distinct()],
            matched.Min(m => m.charge.Date),
            FlowType.Expense,
            cancellationToken);
        return
        [
            .. matched
                .Select(m => (m.charge, m.Bill, m.Target, Comparison: PriceRiseMatcher.Compare(m.Target, m.charge, history)))
                .Where(m => m.Comparison is { IsRise: true })
                .Select(m => new PriceRise(
                    m.Bill.UserId,
                    m.charge.AccountId,
                    m.Bill.Id.Value,
                    m.Bill.Name,
                    m.charge.TransactionId,
                    m.Comparison!,
                    m.Target.Currency)),
        ];
    }

    public async Task<IReadOnlyList<Notification>> NotificationsAsync(IReadOnlyList<PriceRise> rises, CancellationToken cancellationToken)
    {
        var billIds = rises.Select(r => (Guid?)r.BillId).Distinct().ToList();
        var raisedBefore = await db.Notifications
            .IgnoreQueryFilters(QueryFilters.OwnerOnly)
            .Where(n => n.Type == NotificationType.RecurringPriceRise && billIds.Contains(n.RelatedId))
            .Select(n => n.Payload)
            .ToListAsync(cancellationToken);
        var raisedTransactions = raisedBefore.Select(p => p?.TransactionId).OfType<Guid>().ToHashSet();
        var visible = new List<PriceRise>();
        foreach (var owner in rises.Where(r => !raisedTransactions.Contains(r.TransactionId)).GroupBy(r => r.OwnerId))
        {
            await using var ownerScope = scopes.CreateUserScope(owner.Key);
            var ownerDb = ownerScope.ServiceProvider.GetRequiredService<AppDbContext>();
            var accountIds = owner.Select(r => r.AccountId).Distinct().ToList();
            var seen = await ownerDb.Accounts.Where(a => accountIds.Contains(a.Id)).Select(a => a.Id).ToHashSetAsync(cancellationToken);
            visible.AddRange(owner.Where(r => seen.Contains(r.AccountId)));
        }

        return [.. visible.Select(Notification)];
    }

    private static Notification Notification(PriceRise rise) => new()
    {
        UserId = rise.OwnerId,
        Type = NotificationType.RecurringPriceRise,
        Title = NotificationFields.Title(rise.BillName),
        Payload = new NotificationPayload
        {
            BillId = rise.BillId,
            TransactionId = rise.TransactionId,
            Amount = NotificationFields.Amount(rise.Comparison.Charged),
            TypicalAmount = NotificationFields.Amount(rise.Comparison.Expected),
            Currency = rise.Currency,
        },
        RelatedType = NotificationRelated.RecurringBill,
        RelatedId = rise.BillId,
    };
}
