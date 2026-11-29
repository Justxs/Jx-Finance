using JxFinance.Common.Json;
using JxFinance.Common.OpenApi;
using JxFinance.Domain.NetWorth;
using JxFinance.Endpoints.NetWorth.Interfaces;
using JxFinance.Endpoints.NetWorth.Shared;

namespace JxFinance.Endpoints.NetWorth.CreateDebt;

public sealed record CreateDebtRequest(
    string Name,
    DebtType Type,
    [property: Money(NotNull = true)] decimal? OutstandingAmount,
    decimal? InterestRate,
    DateOnly AsOf,
    [property: Money] decimal? LoanAmount = null,
    DateOnly? FirstPaymentDate = null,
    int? TermMonths = null,
    [property: Money] decimal? MonthlyPayment = null,
    AmortizationType? AmortizationType = null,
    bool TracksPayments = false,
    Scope Scope = Scope.Personal,
    Guid? HouseholdId = null) : IDebtInput;

public sealed class CreateDebtValidator : DebtInputValidator<CreateDebtRequest>;

public sealed class CreateDebtSummary : Summary<CreateDebtEndpoint, CreateDebtRequest>
{
    public CreateDebtSummary()
    {
        Summary = "Add a debt";
        Description = "Starts tracking money owed. The outstanding amount is subtracted from net worth "
            + "from the as-of date onwards. The repayment terms are optional; with a loan amount, an interest rate, "
            + "a first payment date and a term or a monthly payment the debt gets a repayment schedule and a payoff date. "
            + "The debt and its terms are kept in the reporting currency of the day it is created, and later edits keep that currency.";
        ExampleRequest = new CreateDebtRequest(
            "Mortgage",
            DebtType.Mortgage,
            120000.00m,
            2.4m,
            new DateOnly(2026, 9, 1),
            150000.00m,
            new DateOnly(2020, 10, 15),
            360,
            null,
            AmortizationType.Annuity);
        RequestParam(r => r.Type, "Mortgage, Loan, or Other.");
        RequestParam(r => r.OutstandingAmount, "Decimal string with at most two decimal places.");
        RequestParam(r => r.InterestRate, "Optional annual rate as a percentage from 0 to 100 with at most 4 decimal places (debt.ratePrecision), for example 2.4.");
        RequestParam(r => r.AsOf, "The date the balance is good for, as YYYY-MM-DD.");
        this.DescribeDebtSchedule();
        Responses[201] = "The debt was created. The Location header points at it.";
        Responses[400] = SummaryText.ValidationFailed;
    }
}

public sealed class CreateDebtEndpoint(IDebtService debtService) : Endpoint<CreateDebtRequest, DebtResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Debts);
        Group<NetWorthGroup>();
        Description(d => d.ProducesCreated<DebtResponse>());
    }

    public override async Task HandleAsync(CreateDebtRequest req, CancellationToken ct) =>
        await Send.CreatedOrProblemAsync(await debtService.CreateDebtAsync(req, ct), debt => debt.Id, ct);
}
