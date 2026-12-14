using JxFinance.Endpoints.Households.CreateSharedExpense;
using JxFinance.Endpoints.Households.GetSharedExpenses;
using JxFinance.Endpoints.Households.Shared;
using JxFinance.Endpoints.Households.UpdateSharedExpense;

namespace JxFinance.Endpoints.Households.Interfaces;

public interface ISharedExpenseService
{
    Task<Result<PagedResponse<SharedExpenseResponse>>> GetSharedExpensesAsync(
        GetSharedExpensesRequest request,
        CancellationToken cancellationToken);

    Task<Result<SharedExpenseResponse>> CreateSharedExpenseAsync(
        CreateSharedExpenseRequest request,
        CancellationToken cancellationToken);

    Task<Result<SharedExpenseResponse>> UpdateSharedExpenseAsync(
        UpdateSharedExpenseRequest request,
        CancellationToken cancellationToken);

    Task<Result<Guid>> DeleteSharedExpenseAsync(Guid householdId, Guid expenseId, CancellationToken cancellationToken);
}
