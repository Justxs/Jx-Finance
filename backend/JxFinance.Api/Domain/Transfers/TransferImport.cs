using JxFinance.Domain.Accounts;

namespace JxFinance.Domain.Transfers;

public sealed class TransferImport
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public AccountId AccountId { get; set; }
    public required string ImportRef { get; set; }
    public TransferId TransferId { get; set; }
}
