using JxFinance.Domain.Accounts;
using JxFinance.Endpoints.Accounts.Interfaces;
using JxFinance.Endpoints.Accounts.Shared;

namespace JxFinance.Endpoints.Accounts.GetAccounts;

public sealed class GetAccountsRequest
{
    public string? Search { get; init; }

    public string? Iban { get; init; }

    public AccountType? Type { get; init; }

    public AccountSortField? Sort { get; init; }

    public SortDirection? Direction { get; init; }

    public DateOnly? AsOf { get; init; }
}

public sealed class GetAccountsSummary : Summary<GetAccountsEndpoint, GetAccountsRequest>
{
    public GetAccountsSummary()
    {
        Summary = "List accounts";
        Description = "Returns the accounts you can see: your own plus the shared accounts of your "
            + "households, each with its current balance. Filters are optional and combine with AND. With asOf, "
            + "the balances are as of that date instead: only rows dated on or before it count, and currencies and "
            + "holdings are valued at the exchange rates and security prices of that day. The same accounts are "
            + "returned either way.";
        RequestParam(r => r.Search, "Case-insensitive match against the account name.");
        RequestParam(r => r.Iban, "Case-insensitive match against the IBAN.");
        RequestParam(r => r.Type, "Keep only accounts of this type.");
        RequestParam(r => r.Sort, "Field to sort by. Defaults to creation order.");
        RequestParam(r => r.Direction, "Asc or Desc. Defaults to Asc.");
        RequestParam(r => r.AsOf, "Date to compute the balances at, as YYYY-MM-DD. Defaults to today.");
        Responses[200] = "The accounts you can see.";
    }
}

public sealed class GetAccountsEndpoint(IAccountService accountService)
    : Endpoint<GetAccountsRequest, IReadOnlyList<AccountResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Accounts);
        Group<AccountsGroup>();
    }

    public override async Task HandleAsync(GetAccountsRequest req, CancellationToken ct) =>
        await Send.OkAsync(await accountService.GetAllAsync(req, ct), ct);
}

public enum AccountSortField
{
    Created,
    Name,
    Iban,
    Type,
    StartingBalance,
    CurrentBalance,
}
