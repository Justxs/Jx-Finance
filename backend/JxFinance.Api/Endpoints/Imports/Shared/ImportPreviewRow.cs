using JxFinance.Common.Json;
using JxFinance.Domain.Common;
using JxFinance.Endpoints.Transactions.Shared;

namespace JxFinance.Endpoints.Imports.Shared;

public sealed record ImportPreviewRow(
    string ImportRef,
    DateOnly Date,
    string? Payee,
    string? Description,
    [property: Money] decimal Amount,
    FlowType Type,
    bool IsDuplicate,
    bool LooksLikeTransfer,
    Currency Currency,
    Guid? SuggestedCategoryId,
    IReadOnlyList<Guid> SuggestedTagIds,
    string? MatchedRuleName,
    bool IsReversal,
    Guid? SuggestedTransferAccountId,
    UnusualAmountResponse? Unusual = null,
    ImportMatchedTransaction? MatchedTransaction = null,
    ImportMatchedTransaction? RefundCandidate = null,
    CategorySuggestionSource? CategorySource = null,
    decimal? LearnedConfidence = null);
