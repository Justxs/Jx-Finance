using JxFinance.Domain.Investments;
using JxFinance.Endpoints.Investments.GetSecurities;
using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Mappers;
using JxFinance.Endpoints.Investments.Shared;
using JxFinance.Infrastructure.Data;
using JxFinance.Infrastructure.MarketPrices;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Investments.Services;

[RegisterService<ISecurityService>(LifeTime.Scoped)]
public sealed class SecurityService(AppDbContext db, IClock clock) : ISecurityService
{
    public async Task<IReadOnlyList<SecurityResponse>> GetSecuritiesAsync(
        GetSecuritiesRequest request,
        CancellationToken cancellationToken)
    {
        var query = db.Securities.AsQueryable();
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var pattern = LikePattern.Contains(request.Search);
            query = query.Where(s =>
                EF.Functions.ILike(s.Symbol, pattern, LikePattern.Escape)
                || EF.Functions.ILike(s.Name, pattern, LikePattern.Escape)
                || (s.Isin != null && EF.Functions.ILike(s.Isin, pattern, LikePattern.Escape)));
        }

        var securities = await query.OrderBy(s => s.Symbol).ThenBy(s => s.Currency).ToListAsync(cancellationToken);
        return [.. securities.Select(s => s.ToResponse())];
    }

    public async Task<Result<SecurityResponse>> CreateSecurityAsync(
        SaveSecurityRequest request,
        bool isAdministrator,
        CancellationToken cancellationToken)
    {
        var symbol = request.Symbol.Trim().ToUpperInvariant();
        if (request.PriceSource != PriceSource.None && !isAdministrator)
        {
            return new DomainError(ErrorCodes.AccessForbidden, "Only an administrator can choose where the prices of a security come from.");
        }

        if (await db.Securities.AnyAsync(s => s.Symbol == symbol && s.Currency == request.Currency, cancellationToken))
        {
            return Duplicate(symbol, request.Currency);
        }

        if (await MappingErrorAsync(request, null, cancellationToken) is { } mappingError)
        {
            return mappingError;
        }

        var security = new Security();
        db.Securities.Add(security);
        request.ApplyTo(symbol, security);
        await RecordPriceAsync(request, security, cancellationToken);
        if (await db.SaveOrConflictAsync(Duplicate(symbol, request.Currency), cancellationToken) is { } conflict)
        {
            return conflict;
        }

        return security.ToResponse();
    }

    public async Task<Result<SecurityResponse>> UpdateSecurityAsync(SaveSecurityRequest request, CancellationToken cancellationToken)
    {
        var id = new SecurityId(request.Id);
        var symbol = request.Symbol.Trim().ToUpperInvariant();
        var found = await db.Securities.FindOrNotFoundAsync(s => s.Id == id, EntityLookup.NotFound("Security not found."), cancellationToken);
        if (!found.TryGetValue(out var security))
        {
            return found.Error;
        }

        if (await db.Securities.AnyAsync(s => s.Id != id && s.Symbol == symbol && s.Currency == request.Currency, cancellationToken))
        {
            return Duplicate(symbol, request.Currency);
        }

        if (security.Currency != request.Currency
            && await db.InvestmentTransactions
                .IgnoreQueryFilters(QueryFilters.OwnerOnly)
                .AnyAsync(t => t.SecurityId == id || t.RelatedSecurityId == id, cancellationToken))
        {
            return new DomainError(
                ErrorCodes.ValueLocked,
                "The currency cannot change once the security has transactions.");
        }

        if (await MappingErrorAsync(request, security, cancellationToken) is { } mappingError)
        {
            return mappingError;
        }

        request.ApplyTo(symbol, security);
        await RecordPriceAsync(request, security, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);

        return security.ToResponse();
    }

    private Task RecordPriceAsync(SaveSecurityRequest request, Security security, CancellationToken cancellationToken) =>
        request.LastPrice is { } price
            ? SecurityPriceBook.RecordAsync(db, security, request.LastPriceDate ?? clock.Today, price, PriceSourceKind.Manual, cancellationToken)
            : Task.CompletedTask;

    private async Task<DomainError?> MappingErrorAsync(
        SaveSecurityRequest request,
        Security? security,
        CancellationToken cancellationToken)
    {
        var changed = security is null
            || security.PriceSource != request.PriceSource
            || !string.Equals(security.PriceSymbol, request.PriceSymbol?.Trim(), StringComparison.OrdinalIgnoreCase);
        if (request.PriceSource != PriceSource.Eodhd || !changed)
        {
            return null;
        }

        return await db.InstanceSettings.AnyAsync(s => s.EodhdProtectedKey != "", cancellationToken)
            ? null
            : MarketPriceErrors.KeyRequired;
    }

    private static DomainError Duplicate(string symbol, Currency currency) =>
        new(ErrorCodes.ConflictDuplicate, $"{symbol} in {currency.Code} already exists.");
}
