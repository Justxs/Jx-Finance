namespace JxFinance.Tests.Support;

public sealed record IdDto(Guid Id);

public sealed record NamedRow(Guid Id, string Name);

public sealed record SetupDto(string SharedKey);

public sealed record BulkDto(int Updated);

public sealed record CurrenciesDto(string ReportingCurrency, IReadOnlyList<string> Currencies);

public sealed record NotificationDto(Guid Id, Guid? RelatedId, bool IsRead);

public sealed record TrashRow(Guid Id, string Kind, Guid EntityId, string Description, DateTimeOffset DeletedAt);

public sealed record NetWorthSnapshotItemDto(DateOnly Date, string NetWorth);

public sealed record NetWorthHistoryDto(List<NetWorthSnapshotItemDto> Items);

public sealed record PageDto<T>(List<T> Items, int Page, int PageSize, int Total);

public sealed record BalanceDto(string Currency, string Amount);

public sealed record ReconciliationDto(
    Guid Id,
    DateOnly Date,
    string Balance,
    string Currency,
    string Source,
    string LedgerBalance,
    string Difference);

public sealed record AccountDto(
    Guid Id,
    string Name,
    string? Description,
    string? Iban,
    string Type,
    string StartingBalance,
    string CurrentBalance,
    string Scope,
    Guid? HouseholdId,
    string Currency,
    List<BalanceDto> Balances,
    string ReportingBalance,
    string HoldingsValue);

public sealed record BudgetDto(
    Guid Id,
    Guid? CategoryId,
    Guid? TagId,
    string Name,
    string LimitAmount,
    string CarriedAmount,
    string EffectiveLimit,
    string Spent,
    string Remaining,
    string Period,
    bool RolloverEnabled,
    DateOnly WindowStart,
    DateOnly WindowEnd);

public sealed record TransactionLineDto(Guid Id, Guid? CategoryId, string Amount, string? Description);

public sealed record TransactionDto(
    Guid Id,
    Guid AccountId,
    Guid? CategoryId,
    string Type,
    string Amount,
    DateOnly Date,
    string? Description,
    string Source,
    bool IsSplit,
    List<TransactionLineDto>? Lines,
    string Currency,
    string ReportingAmount,
    List<Guid> TagIds,
    Guid? GroupId = null,
    bool EnteredByMe = false);

public sealed record TransactionGroupDto(Guid Id, string Name, int MemberCount, DateOnly FirstDate, DateOnly LastDate);

public sealed record GroupSummaryDto(
    Guid Id,
    string Name,
    DateOnly FirstDate,
    DateOnly LastDate,
    int MemberCount,
    int MatchingCount,
    string NetReportingAmount);

public sealed record LedgerItemDto(string Kind, TransactionDto? Transaction, GroupSummaryDto? Group);

public sealed record GroupMembersDto(List<TransactionDto> Items, bool Truncated);

public sealed record TransferDto(
    Guid Id,
    Guid FromAccountId,
    Guid ToAccountId,
    string Amount,
    DateOnly Date,
    string? Description,
    string Currency,
    string ReceivedAmount,
    string ReceivedCurrency,
    bool FromAccountImported,
    bool ToAccountImported);

public sealed record AuditDto(Guid ActorUserId, string Action, string EntityKind, Guid? EntityId, List<ChangeDto> Changes);

public sealed record CategoryDto(Guid? CategoryId, string Amount);

public sealed record ChangeDto(string Field, string? From, string? To);

public sealed record ConfirmDto(int Imported, int SkippedDuplicates, int Linked);

public sealed record ConversionRow(Guid Id, Guid AccountId, Guid? FeeTransactionId);

public sealed record DebtDto(Guid Id, string? TrackedBalance);

public sealed record DriftRowDto(Guid Id, string Change);

public sealed record HoldingDto(SecurityDto Security, string Quantity, string CostBasis);

public sealed record PortfolioDto(List<HoldingDto> Holdings);

public sealed record LocatedDto(Guid Id, string? Place, decimal? Latitude, decimal? Longitude);

public sealed record LoginDto(bool TwoFactorRequired, ProfileDto? Profile);

public sealed record MatchedDto(Guid Id);

public sealed record Member(TestUser User, HttpClient Client);

public sealed record MonthStatusDto(DateOnly Month, string Status);

public sealed record NetWorthDto(string Accounts, string Assets, string Debts, string NetWorth);

public sealed record PayeeDto(string? PayeeKey, string? Label, string Amount, string? ComparisonAmount, int Count);

public sealed record PaymentDto(Guid Id, Guid TransactionId);

public sealed record PlaceDto(string Name, int Count, decimal? Latitude, decimal? Longitude, bool Nearby);

public sealed record PriceDto(DateOnly Date, string Price, string Source);

public sealed record ProfileDto(Guid Id);

public sealed record RefundOfDto(Guid Id, DateOnly Date, string? Description);

public sealed record ReviewDto(string Status);

public sealed record SecurityDto(Guid Id, string Symbol);

public sealed record SummaryDto(int Count, string TotalIncome, string TotalExpense);

public sealed record TagDto(Guid? TagId, string Amount, string? ComparisonAmount);

public sealed record TrendDto(DateOnly BucketStart, string Income, string Expense);

public sealed record TrendItemDto(int Year, int Month, string Income, string Expense);

public sealed record MonthlyTrendDto(List<TrendItemDto> Items);

public sealed record UnusualDto(string Basis);

public sealed record YearDto(int Year, List<MonthStatusDto> Months);
