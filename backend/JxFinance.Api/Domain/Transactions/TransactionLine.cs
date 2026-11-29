using JxFinance.Domain.Categories;

namespace JxFinance.Domain.Transactions;

public sealed class TransactionLine
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid UserId { get; set; }
    public TransactionId TransactionId { get; set; }
    public CategoryId? CategoryId { get; set; }
    public Money Amount { get; set; }
    public string? Description { get; set; }
    public int Position { get; set; }
}
