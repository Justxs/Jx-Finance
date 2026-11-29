using FluentValidation;
using JxFinance.Common.Amortization;
using JxFinance.Common.OpenApi;
using JxFinance.Endpoints.NetWorth.Interfaces;
using JxFinance.Endpoints.NetWorth.Shared;

namespace JxFinance.Endpoints.NetWorth.GetDebtSchedule;

public sealed class GetDebtScheduleRequest
{
    public Guid Id { get; init; }

    public string? ExtraMonthly { get; init; }

    public string? LumpSum { get; init; }

    public DateOnly? LumpSumDate { get; init; }
}

public sealed class GetDebtScheduleValidator : Validator<GetDebtScheduleRequest>
{
    public GetDebtScheduleValidator()
    {
        RuleFor(r => r.ExtraMonthly).IsNonNegativeMoneyText();
        RuleFor(r => r.LumpSum).IsNonNegativeMoneyText();
        RuleFor(r => r.LumpSumDate)
            .IsPresent()
            .WithMessage("A lump sum needs the date it is paid.")
            .When(r => DecimalRules.ParseMoneyText(r.LumpSum) is > 0);
    }
}

public sealed class GetDebtScheduleSummary : Summary<GetDebtScheduleEndpoint, GetDebtScheduleRequest>
{
    public GetDebtScheduleSummary()
    {
        Summary = "Get the repayment schedule of a debt";
        Description = "Computes the monthly amortization schedule of a debt from its loan amount, annual interest rate, "
            + "first payment date and either its term or its fixed monthly payment. Every row splits the payment into "
            + "interest and principal, amounts are rounded to cents and the last payment absorbs the rounding. "
            + "The schedule is computed on every request and never stored. With extraMonthly or lumpSum the response "
            + "also carries withExtra, the same debt repaid with those overpayments and the same payment, and what they save, "
            + "and lowerPayment, the other choice: the same number of payments, with the payment recomputed for the "
            + "remaining term after every overpayment, the first lowered payment and the interest that saves.";
        Params["id"] = "The debt id.";
        RequestParam(r => r.ExtraMonthly, "Optional overpayment added to every monthly payment, as a decimal string such as \"100.00\".");
        RequestParam(r => r.LumpSum, "Optional one-off overpayment, as a decimal string. Needs lumpSumDate.");
        RequestParam(r => r.LumpSumDate, "The date of the one-off overpayment; it is paid with the first scheduled payment on or after it.");
        Responses[200] = "The schedule, its totals and the scheduled balance as of today.";
        Responses[400] = SummaryText.ValidationFailed
            + " debt.scheduleIncomplete when the debt lacks a loan amount, rate, first payment date, or term and payment; "
            + "debt.paymentTooSmall when the payment does not repay it within 50 years.";
        Responses[404] = "No such debt belongs to the signed-in user.";
    }
}

public sealed class GetDebtScheduleEndpoint(IDebtService debtService) : Endpoint<GetDebtScheduleRequest, DebtScheduleResponse>
{
    public override void Configure()
    {
        Get(ApiRoutes.Debts + "/{id}/schedule");
        Group<NetWorthGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(GetDebtScheduleRequest req, CancellationToken ct)
    {
        var extra = new ExtraPayments(
            DecimalRules.ParseMoneyText(req.ExtraMonthly) ?? 0,
            DecimalRules.ParseMoneyText(req.LumpSum) ?? 0,
            req.LumpSumDate);
        await Send.OkOrProblemAsync(await debtService.GetDebtScheduleAsync(req.Id, extra, ct), ct);
    }
}
