using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using FastEndpoints.Mcp;
using JxFinance.Common.Middleware;
using JxFinance.Common.Settings;
using JxFinance.Infrastructure.Auth;
using JxFinance.Infrastructure.Data;
using ModelContextProtocol;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace JxFinance.Common.Mcp;

public static class McpTools
{
    public const string Path = "/api/mcp";

    public const string ServerName = "jx-finance";

    public const string IdempotencyKeyArgument = "idempotencyKey";

    public const string Instructions =
        "Jx Finance is a self-hosted household ledger. It records what the member enters or imports and never connects to a bank or moves money.\n"
        + "- Amounts are decimal strings with at most two decimals, such as \"12.40\". A transaction is income or an expense with a positive amount; a refund is an expense with a negative amount. Transfers move money between accounts and are never income or expense.\n"
        + "- Every account has its own currency. Totals, budgets and reports are in the reporting currency that get_currencies names.\n"
        + "- A date such as a transaction date is a calendar day, YYYY-MM-DD, never converted between time zones. An instant such as createdAt carries its UTC offset.\n"
        + "- Answers cover the member's own records and the shared accounts of their households. A connection that sends the X-Active-Household header with a household id narrows every tool to that household.\n"
        + "- List tools are paged: pageSize defaults to 20 and is at most 200. For totals, call get_transactions_summary or get_report_summary instead of adding up pages.\n"
        + "- Writes need ids: look them up with get_accounts, get_categories and get_tags first. update_transaction replaces the whole transaction, so read it with get_transaction and send every field back with the version you read.\n"
        + "- Give every write a new idempotencyKey and send the same key again only to retry that same write, so a retry is not recorded twice.";

    public static void OptIn(EndpointDefinition definition)
    {
        var method = definition.Verbs[0];
        if (definition.AllowedRoles is { Count: > 0 }
            || definition.EndpointMetadata?.OfType<NotAnMcpTool>().Any() is true
            || (HttpMethods.IsGet(method) && definition.ResDtoType == typeof(object))
            || PersonalApiTokenGateMiddleware.Refusal(method, canWrite: true, definition.EndpointMetadata) is not null)
        {
            return;
        }

        var name = NameOf(definition);
        definition.McpTool(name, configure: tool =>
        {
            tool.Title = definition.EndpointSummary?.Summary;
            tool.Hints.ReadOnly = HttpMethods.IsGet(method);
            tool.Hints.Idempotent = !HttpMethods.IsPost(method) && !HttpMethods.IsPatch(method);
            tool.Hints.Destructive = HttpMethods.IsGet(method) ? null : !IsAdditive(method, name);
            tool.Hints.OpenWorld = false;
        });
    }

    public static void Configure(McpOptions options) =>
        options.ToolVisibilityFilter = (definition, caller, context) =>
            IsVisible(definition, caller, context.RequestServices.GetRequiredService<IInstanceSettingsStore>().Current);

    public static void ConfigureServer(McpServerOptions options)
    {
        options.ServerInfo = new Implementation
        {
            Name = ServerName,
            Title = "Jx Finance",
            Version = typeof(McpTools).Assembly.GetName().Version?.ToString() ?? "1.0.0",
        };
        options.ServerInstructions = Instructions;
    }

    public static void ConfigureRoute(IEndpointConventionBuilder route) =>
        route.RequireAuthorization().WithMetadata(McpRoute.Instance).ExcludeFromDescription();

    public static bool IsVisible(EndpointDefinition definition, ClaimsPrincipal caller, InstanceSettingsSnapshot settings) =>
        caller.HasClaim(claim => claim.Type == AuthClaims.TokenId)
        && definition.EndpointMetadata?.OfType<RequiresFeature>().All(required => settings.IsEnabled(required.Feature)) is not false
        && PersonalApiTokenGateMiddleware.Refusal(
            definition.Verbs[0],
            caller.HasClaim(AuthClaims.TokenAccess, nameof(TokenAccess.ReadWrite)),
            definition.EndpointMetadata) is null;

    public static McpRequestHandler<ListToolsRequestParams, ListToolsResult> DescribeArguments(
        McpRequestHandler<ListToolsRequestParams, ListToolsResult> next) =>
        async (context, cancellationToken) =>
        {
            var result = await next(context, cancellationToken);
            var parametersByTool = context.Services!.GetRequiredService<EndpointDataSource>().Endpoints
                .Select(endpoint => endpoint.Metadata.GetMetadata<EndpointDefinition>())
                .OfType<EndpointDefinition>()
                .Where(definition => definition.EndpointMetadata?.OfType<McpToolInfo>().Any() is true)
                .Distinct()
                .ToDictionary(NameOf, definition => definition.EndpointSummary?.Params ?? []);

            for (var i = 0; i < result.Tools.Count; i++)
            {
                var tool = result.Tools[i];
                var writes = tool.Annotations?.ReadOnlyHint is not true;
                if (parametersByTool.TryGetValue(tool.Name, out var parameters) && (parameters.Count > 0 || writes))
                {
                    result.Tools[i] = WithArguments(tool, parameters, writes);
                }
            }

            return result;
        };

    public static McpRequestHandler<CallToolRequestParams, CallToolResult> HonourIdempotencyKey(
        McpRequestHandler<CallToolRequestParams, CallToolResult> next) =>
        async (context, cancellationToken) =>
        {
            if (context.Params?.Arguments is not { } arguments || !arguments.Remove(IdempotencyKeyArgument, out var given))
            {
                return await next(context, cancellationToken);
            }

            var key = given.ValueKind == JsonValueKind.String ? given.GetString()! : string.Empty;
            if (IdempotencyKeyClaim.KeyError(key) is { } invalid)
            {
                return Refused(invalid);
            }

            if (!Guid.TryParse(context.User?.FindFirstValue(AuthClaims.TokenId), out var tokenId))
            {
                return await next(context, cancellationToken);
            }

            var services = context.Services!;
            var claim = new IdempotencyKeyClaim(services.GetRequiredService<AppDbContext>(), tokenId, key);
            var outcome = await claim.TakeAsync(
                RequestHash(context.Params.Name, arguments, context.User!),
                services.GetRequiredService<IClock>().UtcNow,
                cancellationToken);
            if (outcome.Stored?.Body is { } stored)
            {
                return JsonSerializer.Deserialize<CallToolResult>(stored, McpJsonUtilities.DefaultOptions)!;
            }

            if (outcome.Refusal is { } refusal)
            {
                return Refused(refusal);
            }

            CallToolResult result;
            try
            {
                result = await next(context, cancellationToken);
            }
            catch
            {
                await claim.ReleaseAsync(outcome.ClaimedAt);
                throw;
            }

            if (result.IsError is true)
            {
                await claim.ReleaseAsync(outcome.ClaimedAt);
            }
            else
            {
                await claim.StoreAsync(
                    outcome.ClaimedAt,
                    StatusCodes.Status200OK,
                    JsonSerializer.Serialize(result, McpJsonUtilities.DefaultOptions),
                    location: null);
            }

            return result;
        };

    private static bool IsAdditive(string method, string name) =>
        HttpMethods.IsPost(method) && !name.StartsWith("bulk_", StringComparison.Ordinal);

    private static string NameOf(EndpointDefinition definition) =>
        JsonNamingPolicy.SnakeCaseLower.ConvertName(definition.EndpointType.Name.Replace("Endpoint", string.Empty, StringComparison.Ordinal));

    private static string RequestHash(string tool, IDictionary<string, JsonElement> arguments, ClaimsPrincipal caller) =>
        IdempotencyMiddleware.RequestHash(
            "MCP",
            tool,
            string.Empty,
            caller.FindFirstValue(AuthClaims.ActiveHousehold) ?? string.Empty,
            Encoding.UTF8.GetBytes(JsonSerializer.Serialize(arguments, McpJsonUtilities.DefaultOptions)));

    private static CallToolResult Refused(DomainError error) => new()
    {
        Content = [new TextContentBlock { Text = JsonSerializer.Serialize(new { code = error.Code, detail = error.Message }) }],
        IsError = true,
    };

    private static Tool WithArguments(Tool tool, Dictionary<string, string> parameters, bool writes)
    {
        var schema = JsonSerializer.SerializeToNode(tool.InputSchema)!.AsObject();
        if (schema["properties"] is not JsonObject properties)
        {
            properties = [];
            schema["properties"] = properties;
        }

        foreach (var (name, property) in properties)
        {
            if (property is JsonObject argument
                && argument["description"] is null
                && parameters.GetValueOrDefault(char.ToUpperInvariant(name[0]) + name[1..]) is { } description)
            {
                argument["description"] = description;
            }
        }

        if (writes)
        {
            properties[IdempotencyKeyArgument] = new JsonObject
            {
                ["type"] = "string",
                ["minLength"] = 1,
                ["maxLength"] = ApiIdempotencyKey.KeyMaxLength,
                ["description"] = "Optional. A new key for each write, such as a UUID; sending the same key and arguments again within 24 hours returns the first answer instead of writing twice.",
            };
        }

        return new Tool
        {
            Name = tool.Name,
            Title = tool.Title,
            Description = tool.Description,
            InputSchema = JsonSerializer.SerializeToElement(schema),
            OutputSchema = tool.OutputSchema,
            Annotations = tool.Annotations,
            Icons = tool.Icons,
            Meta = tool.Meta,
        };
    }
}
