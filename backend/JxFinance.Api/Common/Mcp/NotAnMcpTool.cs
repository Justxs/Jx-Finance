namespace JxFinance.Common.Mcp;

public sealed record NotAnMcpTool
{
    public static NotAnMcpTool Instance { get; } = new();
}
