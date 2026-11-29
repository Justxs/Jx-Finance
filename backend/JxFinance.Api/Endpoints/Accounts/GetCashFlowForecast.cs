using FluentValidation;
using JxFinance.Common.Json;
using JxFinance.Domain.RecurringBills;
using JxFinance.Endpoints.Accounts.Interfaces;

namespace JxFinance.Endpoints.Accounts.GetCashFlowForecast;

public sealed class GetCashFlowForecastRequest
{
    public int Days { get; init; } = 90;

    public Guid? WhatIfAccountId { get; init; }

    public decimal? WhatIfAmount { get; init; }

    public DateOnly? WhatIfDate { get; init; }

    public ForecastWhatIf? WhatIf =>
        WhatIfAccountId is { } accountId && WhatIfAmount is { } amount && WhatIfDate is { } date
            ? new ForecastWhatIf(accountId, amount, date)
            : null;
}

public sealed record AccountForecastResponse(
    Guid AccountId,
    string AccountName,
    Currency Currency,
    [property: Money] decimal StartBalance,
    [property: Money] decimal? UsualDailySpending,
    [property: Money] decimal LowestBalance,
    DateOnly LowestOn,
    DateOnly? BelowZeroOn,
    DateOnly? BelowZeroWithSpendingOn,
    bool OtherCurrencies,
    IReadOnlyList<ForecastEntryResponse> Entries);

public sealed record CashFlowForecastResponse(
    DateOnly From,
    DateOnly To,
    IReadOnlyList<AccountForecastResponse> Accounts,
    IReadOnlyList<ForecastSkippedEntry> NotCounted);

public sealed record ForecastEntryResponse(
    DateOnly Date,
    ForecastEntrySource Source,
    Guid? BillId,
    string? Name,
    RecurringBillShape? Shape,
    [property: Money] decimal Amount,
    bool Estimated,
    bool Overdue,
    [property: Money] decimal BalanceAfter);

public sealed class GetCashFlowForecastValidator : Validator<GetCashFlowForecastRequest>
{
    public GetCashFlowForecastValidator()
    {
        RuleFor(r => r.Days).IsWithin(30, 90);
        RuleFor(r => r.WhatIfAmount!.Value).IsNonZeroMoney().When(r => r.WhatIfAmount is not null).OverridePropertyName(nameof(GetCashFlowForecastRequest.WhatIfAmount));
        RuleFor(r => r)
            .Must(r => (r.WhatIfAccountId is null) == (r.WhatIfAmount is null) && (r.WhatIfAmount is null) == (r.WhatIfDate is null))
            .WithErrorCode(ErrorCodes.Required)
            .WithMessage("A what-if payment needs its account, amount and date together.")
            .WithName(nameof(GetCashFlowForecastRequest.WhatIfAmount));
    }
}

public sealed class GetCashFlowForecastSummary : Summary<GetCashFlowForecastEndpoint, GetCashFlowForecastRequest>
{
    public GetCashFlowForecastSummary()
    {
        Summary = "Forecast account balances from recurring entries";
        Description = "Projects each visible account's balance in its main currency from today to the end of the "
            + "horizon. It starts from the balance as of today, places ledger rows already dated after today on "
            + "their own dates, and adds every occurrence of the caller's own active recurring entries: expenses "
            + "and income on their account, transfers out of the source and, when the caller can see it, into the "
            + "destination at the newest exchange rate. A fixed entry counts its amount; a variable entry counts the "
            + "median of its last six matching rows within 13 months and is marked estimated. An occurrence before "
            + "today is placed on today and marked overdue, and the next one is skipped when a matching row already "
            + "paid it. usualDailySpending is the median daily spending of the last three complete months outside the "
            + "entries, null with less history. Only accounts with an entry in the horizon are listed, those that go "
            + "below zero first. notCounted names the entries that could not be placed. Nothing is stored. Needs the "
            + "recurringBills feature.";
        RequestParam(r => r.Days, "How many days after today to project, from 30 to 90. Defaults to 90.");
        RequestParam(r => r.WhatIfAccountId, "Optional: the account of a payment to try without saving it. Sent with whatIfAmount and whatIfDate.");
        RequestParam(r => r.WhatIfAmount, "Optional: the signed amount of the tried payment in the account's currency, negative for money out. It shows as an entry with source whatIf.");
        RequestParam(r => r.WhatIfDate, "Optional: the date of the tried payment. A date outside the horizon, or an account you cannot see, leaves the forecast as it is.");
        Responses[200] = "The forecast per account and the entries left out.";
        Responses[400] = "days is outside 30 to 90, the what-if amount is zero or not money, or the three what-if parameters were not sent together (required).";
    }
}

public sealed class GetCashFlowForecastEndpoint(ICashFlowForecastService forecastService)
    : Endpoint<GetCashFlowForecastRequest, CashFlowForecastResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Accounts + "/forecast");
        Group<AccountsGroup>();
    }

    public override async Task HandleAsync(GetCashFlowForecastRequest req, CancellationToken ct) =>
        await Send.OkAsync(await forecastService.GetAsync(req.Days, req.WhatIf, ct), ct);
}

public enum ForecastEntrySource
{
    Recurring,
    Ledger,
    WhatIf,
}

public enum ForecastSkipReason
{
    NoAccount,
    NoHistory,
    AccountNotVisible,
    NoExchangeRate,
}

public sealed record ForecastSkippedEntry(Guid BillId, string Name, ForecastSkipReason Reason);

public sealed record ForecastWhatIf(Guid AccountId, decimal Amount, DateOnly Date);
