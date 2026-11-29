namespace JxFinance.Domain.Settings;

public sealed record FeatureFlags(
    bool Investments,
    bool ReceiptReading,
    bool ApiTokens,
    bool Locations,
    bool LearnedCategories)
{
    public static FeatureFlags All { get; } = new(true, true, true, true, true);

    public static FeatureFlags Default { get; } = All with { ApiTokens = false, Locations = false, LearnedCategories = false };

    public bool IsEnabled(Feature feature) => feature switch
    {
        Feature.Investments => Investments,
        Feature.ReceiptReading => ReceiptReading,
        Feature.ApiTokens => ApiTokens,
        Feature.Locations => Locations,
        Feature.LearnedCategories => LearnedCategories,
        _ => true,
    };
}
