namespace JxFinance.Endpoints.Settings.GetExchangeRateEntries;

public sealed class GetExchangeRateEntriesValidator : Validator<GetExchangeRateEntriesRequest>
{
    public GetExchangeRateEntriesValidator()
    {
        RuleFor(r => r.Currency).IsKnownEnum();
    }
}
