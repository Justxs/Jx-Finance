using JxFinance.Domain.NetWorth;

namespace JxFinance.Endpoints.NetWorth.Services;

public static class DatedValueBooks
{
    public static DatedValueBook<Asset, AssetValuation> Assets { get; } = new(
        db => db.AssetValuations,
        asset => asset.Id,
        asset => v => v.AssetId == asset.Id,
        (asset, date) => new AssetValuation { AssetId = asset.Id, Date = date },
        new DomainError(ErrorCodes.AssetLastValuation, "An asset keeps at least one valuation. Delete the asset instead."),
        new DomainError(ErrorCodes.ConflictBusy, "Someone else recorded a valuation for that date just now. Try again."),
        EntityLookup.NotFound("No valuation is recorded for that date."));

    public static DatedValueBook<Debt, DebtBalanceEntry> Debts { get; } = new(
        db => db.DebtBalanceEntries,
        debt => debt.Id,
        debt => e => e.DebtId == debt.Id,
        (debt, date) => new DebtBalanceEntry { DebtId = debt.Id, Date = date },
        new DomainError(ErrorCodes.DebtLastBalance, "A debt keeps at least one recorded balance. Delete the debt instead."),
        new DomainError(ErrorCodes.ConflictBusy, "Someone else recorded a balance for that date just now. Try again."),
        EntityLookup.NotFound("No balance is recorded for that date."));
}
