using JxFinance.Domain.RecurringBills;

namespace JxFinance.Tests.Support;

public static class Bills
{
    public static RecurringBill Scheduled(DateOnly due, RecurringBillCadence cadence)
    {
        var bill = new RecurringBill { Name = "Rent", Cadence = cadence, Amount = 100m };
        bill.Schedule(due);
        return bill;
    }
}
