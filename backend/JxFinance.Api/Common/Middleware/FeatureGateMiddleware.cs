using JxFinance.Common.Errors;
using JxFinance.Common.Settings;
using JxFinance.Domain.Common;

namespace JxFinance.Common.Middleware;

public sealed class FeatureGateMiddleware(RequestDelegate next, IInstanceSettingsStore settings)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var feature = context.GetEndpoint()?.Metadata.GetMetadata<RequiresFeature>()?.Feature;
        if (feature is not { } gated || settings.Current.IsEnabled(gated))
        {
            await next(context);
            return;
        }

        await ProblemResponses.WriteAsync(
            context,
            new DomainError(ErrorCodes.FeatureDisabled, $"The {gated} feature is turned off for this installation."));
    }
}
