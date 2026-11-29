namespace JxFinance.Domain.NetWorth;

public interface IDatedValueOwner
{
    Money Value { get; set; }
    DateOnly AsOf { get; set; }
}
