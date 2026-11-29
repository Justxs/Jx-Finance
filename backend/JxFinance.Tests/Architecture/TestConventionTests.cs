using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;

namespace JxFinance.Tests.Architecture;

public sealed class TestConventionTests
{
    private static readonly Lazy<List<(string File, SyntaxNode Root)>> Files = new(ReadFiles);

    private static IEnumerable<(string File, MethodDeclarationSyntax Method)> Methods =>
        Files.Value.SelectMany(file => file.Root.DescendantNodes()
            .OfType<MethodDeclarationSyntax>()
            .Where(method => method.Body is not null || method.ExpressionBody is not null)
            .Select(method => (file.File, method)));

    [Fact]
    public void No_two_test_files_declare_the_same_helper()
    {
        var copies = Files.Value
            .SelectMany(file => Helpers(file.Root).Select(helper => (file.File, Helper: helper, Shape: Shape(helper, file.Root))))
            .GroupBy(helper => helper.Shape)
            .Select(group => (Name: Name(group.First().Helper), Files: group.Select(helper => helper.File).Distinct().Order(StringComparer.Ordinal).ToList()))
            .Where(copy => copy.Files.Count > 1)
            .Select(copy => $"{copy.Name} in {string.Join(", ", copy.Files)}")
            .ToList();

        Assert.True(copies.Count == 0, $"The same helper is declared in more than one file; keep one in Support and call it: {string.Join("; ", copies)}");
    }

    [Fact]
    public void Every_test_asserts_something()
    {
        var helpers = Methods.Where(method => !IsTest(method.Method)).Select(method => method.Method).ToList();
        var asserting = new HashSet<string>(StringComparer.Ordinal);
        int found;
        do
        {
            found = helpers.RemoveAll(helper => Asserts(helper, asserting) && asserting.Add(helper.Identifier.Text));
        }
        while (found > 0);

        var silent = Methods
            .Where(method => IsTest(method.Method) && !Asserts(method.Method, asserting))
            .Select(method => $"{method.File}: {method.Method.Identifier.Text}")
            .ToList();

        Assert.True(silent.Count == 0, $"These tests assert nothing: {string.Join(", ", silent)}");
    }

    private static List<(string File, SyntaxNode Root)> ReadFiles()
    {
        var directory = RepoPath.Of("JxFinance.Tests");
        return [.. Directory.EnumerateFiles(directory, "*.cs", SearchOption.AllDirectories)
            .Select(file => Path.GetRelativePath(directory, file))
            .Where(file => !RepoPath.IsBuildOutput(file))
            .Select(file => (file, CSharpSyntaxTree.ParseText(File.ReadAllText(Path.Combine(directory, file))).GetRoot()))];
    }

    private static IEnumerable<MemberDeclarationSyntax> Helpers(SyntaxNode root) =>
        root.DescendantNodes().OfType<TypeDeclarationSyntax>().Where(type => type.Parent is not TypeDeclarationSyntax).SelectMany(type => type.Members.Where(member => member switch
        {
            TypeDeclarationSyntax => true,
            MethodDeclarationSyntax method => !IsTest(method) && (method.Body is not null || method.ExpressionBody is not null),
            _ => false,
        }));

    private static string Name(MemberDeclarationSyntax helper) => helper switch
    {
        TypeDeclarationSyntax type => type.Identifier.Text,
        MethodDeclarationSyntax method => method.Identifier.Text,
        _ => helper.Kind().ToString(),
    };

    private static bool IsTest(MethodDeclarationSyntax method) =>
        method.AttributeLists.SelectMany(list => list.Attributes).Any(attribute => attribute.Name.ToString() is "Fact" or "Theory");

    private static string Shape(MemberDeclarationSyntax helper, SyntaxNode root)
    {
        var local = root.DescendantNodes().OfType<TypeDeclarationSyntax>().Where(type => type.Parent is TypeDeclarationSyntax).GroupBy(type => type.Identifier.Text).ToDictionary(group => group.Key, group => (MemberDeclarationSyntax)group.First());
        var seen = new HashSet<MemberDeclarationSyntax>();
        var pending = new Queue<MemberDeclarationSyntax>([helper]);
        var text = new List<string>();
        while (pending.TryDequeue(out var member))
        {
            if (!seen.Add(member))
            {
                continue;
            }

            text.Add(member.WithAttributeLists(default).WithModifiers(default).NormalizeWhitespace().ToFullString());
            foreach (var name in member.DescendantNodes().OfType<IdentifierNameSyntax>())
            {
                if (local.TryGetValue(name.Identifier.Text, out var type))
                {
                    pending.Enqueue(type);
                }
            }
        }

        return string.Join("\n", text);
    }

    private static bool Asserts(MethodDeclarationSyntax method, HashSet<string> asserting)
    {
        var known = new HashSet<string>(asserting, StringComparer.Ordinal);
        var locals = method.DescendantNodes().OfType<LocalFunctionStatementSyntax>().ToList();
        int found;
        do
        {
            found = locals.RemoveAll(local => CallsAssertion(local, known) && known.Add(local.Identifier.Text));
        }
        while (found > 0);

        return CallsAssertion(method, known);
    }

    private static bool CallsAssertion(SyntaxNode body, HashSet<string> asserting) =>
        body.DescendantNodes(node => node == body || node is not LocalFunctionStatementSyntax).OfType<InvocationExpressionSyntax>().Any(call => call.Expression switch
        {
            MemberAccessExpressionSyntax { Expression: IdentifierNameSyntax { Identifier.Text: "Assert" } } => true,
            MemberAccessExpressionSyntax { Name.Identifier.Text: var name } => IsAssertion(name, asserting),
            SimpleNameSyntax { Identifier.Text: var name } => IsAssertion(name, asserting),
            _ => false,
        });

    private static bool IsAssertion(string name, HashSet<string> asserting) =>
        name.StartsWith("Assert", StringComparison.Ordinal) || name == "EnsureSuccessStatusCode" || asserting.Contains(name);
}
