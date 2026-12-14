using JxFinance.Common.ExchangeRates;
using JxFinance.Common.Sharing;
using JxFinance.Domain.Accounts;
using JxFinance.Endpoints.Accounts.CreateAccount;
using JxFinance.Endpoints.Accounts.GetAccounts;
using JxFinance.Endpoints.Accounts.Interfaces;
using JxFinance.Endpoints.Accounts.Mappers;
using JxFinance.Endpoints.Accounts.Shared;
using JxFinance.Endpoints.Accounts.UpdateAccount;
using JxFinance.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JxFinance.Endpoints.Accounts.Services;

[RegisterService<IAccountService>(LifeTime.Scoped)]
public sealed class AccountService(
    AppDbContext db,
    ICurrentUser currentUser,
    ISharingGuard sharing,
    IExchangeRateService rates,
    IAccountBalanceService balanceService) : IAccountService
{
    private static readonly DomainError NotFound = EntityLookup.NotFound("Account not found.");

    public async Task<IReadOnlyList<AccountResponse>> GetAllAsync(
        GetAccountsRequest request,
        CancellationToken cancellationToken)
    {
        var query = db.Accounts.AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = LikePattern.Contains(request.Search);
            query = query.Where(a => EF.Functions.ILike(a.Name, search, LikePattern.Escape));
        }

        if (!string.IsNullOrWhiteSpace(request.Iban))
        {
            var iban = LikePattern.Contains(request.Iban);
            query = query.Where(a => a.Iban != null && EF.Functions.ILike(a.Iban, iban, LikePattern.Escape));
        }

        if (request.Type is { } type)
        {
            query = query.Where(a => a.Type == type);
        }

        var accounts = await query
            .OrderBy(a => a.CreatedAt)
            .ToListAsync(cancellationToken);

        var balances = await balanceService.GetBalancesAsync(accounts, request.AsOf, cancellationToken);

        return [.. Sort(accounts, balances, request).Select(a => a.ToResponse(balances[a.Id], currentUser.Id))];
    }

    private static IEnumerable<Account> Sort(
        List<Account> accounts,
        IReadOnlyDictionary<AccountId, AccountBalance> balances,
        GetAccountsRequest request)
    {
        Func<Account, IComparable?>? key = request.Sort switch
        {
            AccountSortField.Name => a => a.Name,
            AccountSortField.Iban => a => a.Iban ?? string.Empty,
            AccountSortField.Type => a => a.Type.ToString(),
            AccountSortField.StartingBalance => a => balances[a.Id].StartingReporting,
            AccountSortField.CurrentBalance => a => balances[a.Id].Reporting.Amount,
            _ => a => a.CreatedAt,
        };

        return request.Direction == SortDirection.Desc ? accounts.OrderByDescending(key) : accounts.OrderBy(key);
    }

    public async Task<Result<AccountResponse>> GetByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        if (await FindAsync(id, cancellationToken) is not { } account)
        {
            return NotFound;
        }

        return account.ToResponse(await BalanceAsync(account, cancellationToken), currentUser.Id);
    }

    public async Task<Result<AccountResponse>> CreateAsync(
        CreateAccountRequest request,
        CancellationToken cancellationToken)
    {
        if (await sharing.CheckAsync(request, cancellationToken) is { } sharingError)
        {
            return sharingError;
        }

        var currency = request.Currency ?? rates.ReportingCurrency;
        if (rates.UnusableReason(currency) is { } currencyError)
        {
            return new DomainError(ErrorCodes.CurrencyDisabled, currencyError);
        }

        var account = request.ToEntity(rates.ReportingCurrency);
        db.Accounts.Add(account);
        await db.SaveChangesAsync(cancellationToken);

        return account.ToResponse(await BalanceAsync(account, cancellationToken), currentUser.Id);
    }

    public async Task<Result<AccountResponse>> UpdateAsync(
        UpdateAccountRequest request,
        CancellationToken cancellationToken)
    {
        if (await FindAsync(request.Id, cancellationToken) is not { } account)
        {
            return NotFound;
        }

        if (await sharing.CheckAsync(account, request, cancellationToken) is { } sharingError)
        {
            return sharingError;
        }

        if (request.Currency is { } currency
            && currency != account.Currency
            && rates.UnusableReason(currency) is { } currencyError)
        {
            return new DomainError(ErrorCodes.CurrencyDisabled, currencyError);
        }

        request.ApplyTo(account);
        if (await db.SaveOrStaleAsync(account, request.Version, cancellationToken) is { } stale)
        {
            return stale;
        }

        return account.ToResponse(await BalanceAsync(account, cancellationToken), currentUser.Id);
    }

    public Task<Result<Guid>> ArchiveAsync(Guid id, CancellationToken cancellationToken) =>
        db.DeleteOrNotFoundAsync<Account>(
            id,
            a => a.Id == new AccountId(id),
            NotFound,
            account => Task.FromResult(OwnerCheck.Require(account, currentUser.Id, "Only the owner can archive an account.")),
            cancellationToken);

    public async Task<IReadOnlyList<ArchivedAccountResponse>> GetArchivedAsync(CancellationToken cancellationToken)
    {
        var accounts = await ArchivedAccounts()
            .OrderBy(a => a.Name)
            .ThenBy(a => a.CreatedAt)
            .ToListAsync(cancellationToken);

        return [.. accounts.Select(a => new ArchivedAccountResponse(
            a.Id.Value,
            a.Name,
            a.Description,
            a.Iban,
            a.Type,
            a.StartingBalance.Amount,
            a.Currency,
            a.Scope,
            a.HouseholdId?.Value,
            a.UpdatedAt,
            a.UserId == currentUser.Id))];
    }

    public async Task<Result<AccountResponse>> RestoreAsync(Guid id, CancellationToken cancellationToken)
    {
        var accountId = new AccountId(id);
        var active = await db.Accounts.FirstOrDefaultAsync(a => a.Id == accountId, cancellationToken);
        if (active is not null)
        {
            return active.ToResponse(await BalanceAsync(active, cancellationToken), currentUser.Id);
        }

        if (await ArchivedAccounts().FirstOrDefaultAsync(a => a.Id == accountId, cancellationToken) is not { } account)
        {
            return NotFound;
        }

        if (OwnerCheck.Require(account, currentUser.Id, "Only the owner can restore an account.") is { } forbidden)
        {
            return forbidden;
        }

        if (account.Scope == Scope.Shared &&
            (account.HouseholdId is not { } householdId ||
                !await db.Households.AnyAsync(h => h.Id == householdId, cancellationToken)))
        {
            account.Scope = Scope.Personal;
            account.HouseholdId = null;
        }

        account.IsDeleted = false;
        await db.SaveChangesAsync(cancellationToken);

        return account.ToResponse(await BalanceAsync(account, cancellationToken), currentUser.Id);
    }

    private Task<Account?> FindAsync(Guid id, CancellationToken cancellationToken)
    {
        var accountId = new AccountId(id);
        return db.Accounts.FirstOrDefaultAsync(a => a.Id == accountId, cancellationToken);
    }

    private IQueryable<Account> ArchivedAccounts()
    {
        var userId = currentUser.Id;
        var activeHouseholdId = currentUser.ActiveHouseholdId;

        return db.Accounts
            .IgnoreQueryFilters()
            .Where(a => a.IsDeleted)
            .Where(a => a.UserId == userId ||
                (a.Scope == Scope.Shared && a.HouseholdId != null &&
                    db.HouseholdMemberships.Any(m =>
                        !m.IsDeleted && m.HouseholdId == a.HouseholdId && m.UserId == userId) &&
                    db.HouseholdMemberships.Any(m =>
                        !m.IsDeleted && m.HouseholdId == a.HouseholdId && m.UserId == a.UserId) &&
                    db.Households.Any(h => !h.IsDeleted && h.Id == a.HouseholdId)))
            .Where(a => activeHouseholdId == null || a.Scope == Scope.Personal || a.HouseholdId == activeHouseholdId);
    }

    private async Task<AccountBalance> BalanceAsync(Account account, CancellationToken cancellationToken) =>
        (await balanceService.GetBalancesAsync([account], null, cancellationToken))[account.Id];
}
