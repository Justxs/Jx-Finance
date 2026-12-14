using JxFinance.Common.ExchangeRates;
using JxFinance.Common.References;
using JxFinance.Common.Trash;
using JxFinance.Domain.Accounts;
using JxFinance.Domain.Investments;
using JxFinance.Domain.Trash;
using JxFinance.Endpoints.Investments.CreateInvestmentTransaction;
using JxFinance.Endpoints.Investments.GetInvestmentTransactions;
using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Mappers;
using JxFinance.Endpoints.Investments.Shared;
using JxFinance.Endpoints.Investments.UpdateInvestmentTransaction;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Investments.Services;

[RegisterService<IInvestmentService>(LifeTime.Scoped)]
public sealed class InvestmentService(
    AppDbContext db,
    IExchangeRateService rates,
    IHoldingLedger ledger,
    IDeletionRecorder deletions,
    IReferenceGuard references) : IInvestmentService
{
    private static readonly DomainError TransactionNotFound = EntityLookup.NotFound("Investment transaction not found.");

    private const string OversoldMessage =
        "This would sell more than was held on that date; short positions are not supported.";

    public async Task<PagedResponse<InvestmentTransactionResponse>> GetTransactionsAsync(
        GetInvestmentTransactionsRequest request,
        CancellationToken cancellationToken)
    {
        var query = db.InvestmentTransactions.AsQueryable();
        if (request.AccountId is { } accountId)
        {
            var typedAccountId = new AccountId(accountId);
            query = query.Where(t => t.AccountId == typedAccountId);
        }

        if (request.SecurityId is { } securityId)
        {
            var typedSecurityId = new SecurityId(securityId);
            query = query.Where(t => t.SecurityId == typedSecurityId || t.RelatedSecurityId == typedSecurityId);
        }

        if (request.Type is { } type)
        {
            query = query.Where(t => t.Type == type);
        }

        var page = await query.ToPageAsync(
            request,
            sorted => sorted.OrderByDescending(t => t.Date).ThenByDescending(t => t.CreatedAt),
            cancellationToken);

        var securityIds = page.Items.SelectMany(Portfolio.SecuritiesOf).Distinct().ToList();
        var symbols = await db.Securities
            .Where(s => securityIds.Contains(s.Id))
            .Select(s => new { Key = s.Id, Value = s.Symbol })
            .ToDictionaryAsync(x => x.Key, x => x.Value, cancellationToken);

        return page.Map(t => t.ToResponse(
            t.SecurityId is { } id ? symbols.GetValueOrDefault(id) : null,
            t.RelatedSecurityId is { } relatedId ? symbols.GetValueOrDefault(relatedId) : null));
    }

    public async Task<Result<InvestmentTransactionResponse>> CreateTransactionAsync(
        CreateInvestmentTransactionRequest request,
        CancellationToken cancellationToken)
    {
        var built = await BuildTransactionAsync(request, null, cancellationToken);
        if (built.IsFailure)
        {
            return built.Error;
        }

        var (transaction, security, related) = built.Value;
        if (transaction.SecurityId is not null
            && await IsOversoldAsync(transaction.AccountId, history => history.Append(transaction), cancellationToken))
        {
            return new DomainError(ErrorCodes.HoldingOversold, OversoldMessage);
        }

        db.InvestmentTransactions.Add(transaction);
        await db.SaveChangesAsync(cancellationToken);

        return transaction.ToResponse(security?.Symbol, related?.Symbol);
    }

    public async Task<Result<InvestmentTransactionResponse>> UpdateTransactionAsync(
        UpdateInvestmentTransactionRequest request,
        CancellationToken cancellationToken)
    {
        var transactionId = new InvestmentTransactionId(request.Id);
        if (await db.InvestmentTransactions.FirstOrDefaultAsync(t => t.Id == transactionId, cancellationToken) is not { } transaction)
        {
            return TransactionNotFound;
        }

        if (transaction.Source != InvestmentSource.Manual)
        {
            return Portfolio.TakesCostShare(transaction)
                ? await SetCostShareAsync(transaction, request.CostShare, cancellationToken)
                : new DomainError(
                    ErrorCodes.ResourceReadOnly,
                    "This entry was imported from a broker. Correct it there and import again.");
        }

        var built = await BuildTransactionAsync(request, transaction.CashAmount.Currency, cancellationToken);
        if (built.IsFailure)
        {
            return built.Error;
        }

        var (corrected, security, related) = built.Value;
        corrected.Id = transactionId;

        var movedAway = transaction.AccountId != corrected.AccountId
            || Portfolio.SecuritiesOf(transaction).Except(Portfolio.SecuritiesOf(corrected)).Any();
        if (movedAway
            && await IsOversoldAsync(
                transaction.AccountId,
                history => history.Where(t => t.Id != transactionId),
                cancellationToken))
        {
            return new DomainError(
                ErrorCodes.HoldingDependentSales,
                "Later sales depend on this entry. Correct those first.");
        }

        if (corrected.SecurityId is not null
            && await IsOversoldAsync(
                corrected.AccountId,
                history => history.Where(t => t.Id != transactionId).Append(corrected),
                cancellationToken))
        {
            return new DomainError(ErrorCodes.HoldingOversold, OversoldMessage);
        }

        transaction.AccountId = corrected.AccountId;
        transaction.SecurityId = corrected.SecurityId;
        transaction.RelatedSecurityId = corrected.RelatedSecurityId;
        transaction.Type = corrected.Type;
        transaction.Date = corrected.Date;
        transaction.Quantity = corrected.Quantity;
        transaction.RelatedQuantity = corrected.RelatedQuantity;
        transaction.CostShare = corrected.CostShare;
        transaction.Price = corrected.Price;
        transaction.Fee = corrected.Fee;
        transaction.CashAmount = corrected.CashAmount;
        transaction.ReportingAmount = corrected.ReportingAmount;
        transaction.Description = corrected.Description;
        await db.SaveChangesAsync(cancellationToken);

        return transaction.ToResponse(security?.Symbol, related?.Symbol);
    }

    private async Task<Result<InvestmentTransactionResponse>> SetCostShareAsync(
        InvestmentTransaction transaction,
        decimal? costShare,
        CancellationToken cancellationToken)
    {
        transaction.CostShare = costShare;
        await db.SaveChangesAsync(cancellationToken);

        var (symbol, relatedSymbol) = await SymbolsAsync(transaction, cancellationToken);
        return transaction.ToResponse(symbol, relatedSymbol);
    }

    private async Task<(string? Symbol, string? RelatedSymbol)> SymbolsAsync(
        InvestmentTransaction transaction,
        CancellationToken cancellationToken)
    {
        var securityIds = Portfolio.SecuritiesOf(transaction).ToList();
        var symbols = await db.Securities
            .Where(s => securityIds.Contains(s.Id))
            .ToDictionaryAsync(s => s.Id, s => s.Symbol, cancellationToken);
        return (
            transaction.SecurityId is { } id ? symbols.GetValueOrDefault(id) : null,
            transaction.RelatedSecurityId is { } relatedId ? symbols.GetValueOrDefault(relatedId) : null);
    }

    private async Task<Result<(InvestmentTransaction Transaction, Security? Security, Security? Related)>> BuildTransactionAsync(
        IInvestmentTransactionInput request,
        Currency? keptCurrency,
        CancellationToken cancellationToken)
    {
        var accountFound = await references.AccountCurrencyAsync(new AccountId(request.AccountId), cancellationToken);
        if (!accountFound.TryGetValue(out var accountCurrency))
        {
            return accountFound.Error;
        }

        var security = await SecurityAsync(request.SecurityId, cancellationToken);
        var related = await SecurityAsync(request.RelatedSecurityId, cancellationToken);
        if ((request.SecurityId is not null && security is null) || (request.RelatedSecurityId is not null && related is null))
        {
            return new DomainError(ErrorCodes.ReferenceNotFound, "Security does not exist.");
        }

        if (related is not null && related.Currency != security?.Currency)
        {
            return new DomainError(
                ErrorCodes.HoldingCurrencyDiffers,
                "Both securities must trade in the same currency, because the cost basis moves from one to the other.");
        }

        var inSecurityCurrency = request.Type is InvestmentTransactionType.Buy or InvestmentTransactionType.Sell
            || Portfolio.CorporateActionTypes.Contains(request.Type);
        var currency = (inSecurityCurrency ? null : request.Currency) ?? security?.Currency ?? request.Currency ?? accountCurrency;
        if (currency != keptCurrency && rates.UnusableReason(currency) is { } currencyError)
        {
            return new DomainError(ErrorCodes.CurrencyDisabled, currencyError);
        }

        var transaction = request.ToEntity(currency);
        var reportingAmount = await rates.ToReportingAsync(transaction.CashAmount, transaction.Date, cancellationToken);
        if (reportingAmount.IsFailure)
        {
            return reportingAmount.Error;
        }

        transaction.ReportingAmount = reportingAmount.Value;
        return (transaction, security, related);
    }

    private async Task<Security?> SecurityAsync(Guid? id, CancellationToken cancellationToken)
    {
        if (id is not { } value)
        {
            return null;
        }

        var securityId = new SecurityId(value);
        return await db.Securities.FirstOrDefaultAsync(s => s.Id == securityId, cancellationToken);
    }

    public async Task<Result<Guid>> DeleteTransactionAsync(Guid id, CancellationToken cancellationToken)
    {
        var transactionId = new InvestmentTransactionId(id);
        if (await db.InvestmentTransactions.FirstOrDefaultAsync(t => t.Id == transactionId, cancellationToken) is not { } transaction)
        {
            return TransactionNotFound;
        }

        if (transaction.SecurityId is not null
            && transaction.Type != InvestmentTransactionType.Sell
            && Portfolio.PositionTypes.Contains(transaction.Type)
            && await IsOversoldAsync(transaction.AccountId, history => history.Where(t => t.Id != transactionId), cancellationToken))
        {
            return new DomainError(
                ErrorCodes.HoldingDependentSales,
                "Later sales depend on this entry. Delete those first.");
        }

        var (symbol, relatedSymbol) = await SymbolsAsync(transaction, cancellationToken);
        db.InvestmentTransactions.Remove(transaction);
        deletions.Record(TrashKind.InvestmentTransaction, id, TrashLabel.Investment(transaction, symbol, relatedSymbol));
        await db.SaveChangesAsync(cancellationToken);

        return id;
    }

    private async Task<bool> IsOversoldAsync(
        AccountId accountId,
        Func<IEnumerable<InvestmentTransaction>, IEnumerable<InvestmentTransaction>> change,
        CancellationToken cancellationToken) =>
        (await ledger.NewlyOversoldAsync(accountId, change, cancellationToken)).Count > 0;
}
