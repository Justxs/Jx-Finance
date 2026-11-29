namespace JxFinance.Common.Middleware;

public sealed class CrossSiteRequestMiddleware(RequestDelegate next)
{
    public const string FetchSiteHeader = "Sec-Fetch-Site";

    public static readonly DomainError CrossSite = new(
        ErrorCodes.AccessForbidden,
        "The browser sent this change from another site, so it was refused.");

    private static readonly string[] Trusted = ["same-origin", "none"];

    public async Task InvokeAsync(HttpContext context)
    {
        if (IsRefused(context.Request.Method, context.Request.Headers[FetchSiteHeader]))
        {
            await ProblemResponses.WriteAsync(context, CrossSite);
            return;
        }

        await next(context);
    }

    public static bool IsRefused(string method, string? fetchSite) =>
        !HttpMethods.IsGet(method)
        && !HttpMethods.IsHead(method)
        && !HttpMethods.IsOptions(method)
        && !string.IsNullOrEmpty(fetchSite)
        && !Trusted.Contains(fetchSite, StringComparer.OrdinalIgnoreCase);
}
