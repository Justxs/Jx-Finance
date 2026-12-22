using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using JxFinance.Common.Mcp;
using JxFinance.Infrastructure.Auth;
using JxFinance.Infrastructure.Data;

namespace JxFinance.Common.Middleware;

public sealed class IdempotencyMiddleware(RequestDelegate next)
{
    private const string JsonContentType = "application/json; charset=utf-8";
    private const string ProblemContentType = "application/problem+json";

    public async Task InvokeAsync(HttpContext context, AppDbContext db, IClock clock)
    {
        if (!(HttpMethods.IsPost(context.Request.Method) || HttpMethods.IsPatch(context.Request.Method))
            || context.GetEndpoint()?.Metadata.GetMetadata<McpRoute>() is not null
            || !context.Request.Headers.TryGetValue(ApiIdempotencyKey.HeaderName, out var header)
            || !Guid.TryParse(context.User.FindFirstValue(AuthClaims.TokenId), out var tokenId))
        {
            await next(context);
            return;
        }

        var key = header.ToString();
        if (IdempotencyKeyClaim.KeyError(key) is { } invalid)
        {
            await ProblemResponses.WriteAsync(context, invalid);
            return;
        }

        var request = context.Request;
        request.EnableBuffering();
        using var body = new MemoryStream();
        await request.Body.CopyToAsync(body, context.RequestAborted);
        request.Body.Position = 0;
        var hash = RequestHash(
            request.Method,
            request.Path.Value ?? string.Empty,
            request.QueryString.Value ?? string.Empty,
            request.Headers[ActiveHousehold.HeaderName].ToString(),
            body.ToArray());

        var claim = new IdempotencyKeyClaim(db, tokenId, key);
        var outcome = await claim.TakeAsync(hash, clock.UtcNow, context.RequestAborted);
        if (outcome.Stored is { } stored)
        {
            await ReplayAsync(context, stored);
            return;
        }

        if (outcome.Refusal is { } refusal)
        {
            await ProblemResponses.WriteAsync(context, refusal);
            return;
        }

        await RunAsync(context, claim, outcome.ClaimedAt);
    }

    public static string RequestHash(string method, string path, string query, string household, ReadOnlySpan<byte> body)
    {
        using var hash = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
        foreach (var part in new[] { method, path, query, household })
        {
            hash.AppendData(Encoding.UTF8.GetBytes(part));
            hash.AppendData([0]);
        }

        hash.AppendData(body);
        return Convert.ToHexStringLower(hash.GetHashAndReset());
    }

    private async Task RunAsync(HttpContext context, IdempotencyKeyClaim claim, DateTimeOffset claimedAt)
    {
        var response = context.Response;
        var original = response.Body;
        using var buffer = new MemoryStream();
        response.Body = buffer;
        try
        {
            await next(context);
        }
        catch
        {
            response.Body = original;
            await claim.ReleaseAsync(claimedAt);
            throw;
        }

        response.Body = original;
        if (response.StatusCode >= StatusCodes.Status500InternalServerError)
        {
            await claim.ReleaseAsync(claimedAt);
        }
        else
        {
            var text = buffer.Length == 0 ? null : Encoding.UTF8.GetString(buffer.ToArray());
            var location = response.Headers.Location.ToString();
            await claim.StoreAsync(claimedAt, response.StatusCode, text, location.Length == 0 ? null : location);
        }

        buffer.Position = 0;
        await buffer.CopyToAsync(original, context.RequestAborted);
    }

    private static async Task ReplayAsync(HttpContext context, ApiIdempotencyKey stored)
    {
        var response = context.Response;
        response.StatusCode = stored.StatusCode!.Value;
        response.Headers[ApiIdempotencyKey.ReplayedHeaderName] = "true";
        if (stored.Location is { } location)
        {
            response.Headers.Location = location;
        }

        if (stored.Body is { } body)
        {
            response.ContentType = response.StatusCode >= StatusCodes.Status400BadRequest ? ProblemContentType : JsonContentType;
            await response.WriteAsync(body, context.RequestAborted);
        }
    }
}
