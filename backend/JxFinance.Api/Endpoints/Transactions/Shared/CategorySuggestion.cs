namespace JxFinance.Endpoints.Transactions.Shared;

public sealed record CategorySuggestion(
    Guid? CategoryId,
    CategorySuggestionSource? Source,
    string? RuleName,
    IReadOnlyList<Guid> TagIds,
    decimal? Confidence)
{
    public static readonly CategorySuggestion None = new(null, null, null, [], null);
}
