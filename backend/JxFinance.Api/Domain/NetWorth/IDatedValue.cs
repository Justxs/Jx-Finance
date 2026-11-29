namespace JxFinance.Domain.NetWorth;

public interface IDatedValue
{
    DateOnly Date { get; }
    decimal Value { get; set; }
    string? Note { get; set; }
}
