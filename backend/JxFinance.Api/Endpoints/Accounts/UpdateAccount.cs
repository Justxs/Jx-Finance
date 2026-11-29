using JxFinance.Common.Json;
using JxFinance.Common.OpenApi;
using JxFinance.Domain.Accounts;
using JxFinance.Endpoints.Accounts.Interfaces;
using JxFinance.Endpoints.Accounts.Shared;

namespace JxFinance.Endpoints.Accounts.UpdateAccount;

public sealed record UpdateAccountRequest(
    Guid Id,
    string Name,
    string? Description,
    string? Iban,
    AccountType Type,
    [property: Money(NotNull = true)] decimal? StartingBalance,
    Scope Scope,
    Guid? HouseholdId,
    uint Version,
    Currency? Currency = null) : IAccountInput;

public sealed class UpdateAccountValidator : AccountInputValidator<UpdateAccountRequest>
{
    public UpdateAccountValidator()
    {
        RuleFor(r => r.Version).IsReadVersion();
    }
}

public sealed class UpdateAccountSummary : Summary<UpdateAccountEndpoint, UpdateAccountRequest>
{
    public UpdateAccountSummary()
    {
        Summary = "Update an account";
        Description = "Replaces the editable fields of an account. Moving an account from Personal to "
            + "Shared hands its history to the household; moving it back makes it private again. "
            + "Transactions already posted to the account keep their amounts.";
        ExampleRequest = new UpdateAccountRequest(
            Guid.Empty,
            "Everyday",
            "Salary lands here",
            "LT121000011101001000",
            AccountType.Checking,
            1250.00m,
            Scope.Personal,
            null,
            2041u);
        RequestParam(r => r.Version, SummaryText.ReadVersion);
        Params["id"] = "The account id. Takes precedence over the id in the body.";
        Responses[200] = "The updated account.";
        Responses[400] = "Validation failed, or the named household is not one of yours.";
        Responses[404] = "No such account is visible to the signed-in user.";
        Responses[409] = SummaryText.StaleVersion;
    }
}

public sealed class UpdateAccountEndpoint(IAccountService accountService)
    : Endpoint<UpdateAccountRequest, AccountResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Accounts + "/{id}");
        Group<AccountsGroup>();
        Description(d => d.ProducesProblemDetails(404).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(UpdateAccountRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await accountService.UpdateAsync(req, ct), ct);
}
