using JxFinance.Common.Sharing;

namespace JxFinance.Tests.Support;

public sealed record ShareableInput(Scope Scope, Guid? HouseholdId) : IShareableInput;
