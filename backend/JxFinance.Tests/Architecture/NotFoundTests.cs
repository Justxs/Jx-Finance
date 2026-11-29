using System.Text.RegularExpressions;

namespace JxFinance.Tests.Architecture;

public partial class NotFoundTests
{
    private static readonly string[] AllowedFiles =
    [
        Path.Combine("Common", "EntityLookup.cs"),
        Path.Combine("Common", "Errors", "ErrorCodes.cs"),
    ];

    [Fact]
    public void Not_found_errors_are_built_only_by_the_shared_lookup_helpers()
    {
        var apiDirectory = RepoPath.Of("JxFinance.Api");
        var offenders = Directory
            .EnumerateFiles(apiDirectory, "*.cs", SearchOption.AllDirectories)
            .Select(file => Path.GetRelativePath(apiDirectory, file))
            .Where(file => !RepoPath.IsBuildOutput(file) && !AllowedFiles.Contains(file, StringComparer.OrdinalIgnoreCase))
            .Where(file => ResourceNotFound().IsMatch(File.ReadAllText(Path.Combine(apiDirectory, file))))
            .Order(StringComparer.Ordinal)
            .ToList();

        Assert.True(
            offenders.Count == 0,
            $"Use EntityLookup (FindOrNotFoundAsync, UpdateOrNotFoundAsync, DeleteOrNotFoundAsync or NotFound) instead of ErrorCodes.ResourceNotFound in: {string.Join(", ", offenders)}");
    }


    [GeneratedRegex(@"\bResourceNotFound\b")]
    private static partial Regex ResourceNotFound();
}
