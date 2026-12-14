namespace JxFinance.Endpoints.MonthCloses.Shared;

public sealed record MonthRowChange(Guid Id, DateOnly CountsFrom, DateOnly CountsUntil, DateTimeOffset UpdatedAt);
