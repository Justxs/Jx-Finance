using JxFinance.Domain.Accounts;
using JxFinance.Domain.Common;

namespace JxFinance.Endpoints.Transactions.Shared;

public sealed record CategoryCandidate(AccountId AccountId, FlowType Type, decimal Amount, string? Description, string? Payee = null);
