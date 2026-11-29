using JxFinance.Domain.Households;

namespace JxFinance.Domain.NetWorth;

public sealed class Debt : OwnableEntity, IShareable, IDatedValueOwner
{
    public const int MaxTermMonths = 600;

    public DebtId Id { get; set; } = DebtId.New();
    public required string Name { get; set; }
    public DebtType Type { get; set; }
    public Money OutstandingAmount { get; set; }
    public Currency Currency => OutstandingAmount.Currency;
    public decimal? InterestRate { get; set; }
    public DateOnly AsOf { get; set; }
    Money IDatedValueOwner.Value { get => OutstandingAmount; set => OutstandingAmount = value; }
    public decimal? LoanAmount { get; set; }
    public DateOnly? FirstPaymentDate { get; set; }
    public int? TermMonths { get; set; }
    public decimal? MonthlyPayment { get; set; }
    public AmortizationType AmortizationType { get; set; }
    public bool TracksPayments { get; set; }
    public Scope Scope { get; set; } = Scope.Personal;
    public HouseholdId? HouseholdId { get; set; }

    public DebtBalanceEntry Newest => new() { DebtId = Id, Date = AsOf, Amount = OutstandingAmount.Amount };
}
