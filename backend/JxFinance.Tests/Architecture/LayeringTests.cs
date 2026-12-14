using System.Reflection;
using FastEndpoints;
using NetArchTest.Rules;

namespace JxFinance.Tests.Architecture;

public class LayeringTests
{
    private static readonly Assembly ApiAssembly = typeof(Program).Assembly;

    private static readonly Types ApiTypes = Types.InAssembly(ApiAssembly);

    [Fact]
    public void Endpoint_classes_do_not_access_data_directly()
    {
        var result = ApiTypes
            .That().ResideInNamespace("JxFinance.Endpoints")
            .And().HaveNameEndingWith("Endpoint")
            .ShouldNot().HaveDependencyOnAny(
                "JxFinance.Infrastructure.Data",
                "Microsoft.EntityFrameworkCore")
            .GetResult();

        Assert.True(result.IsSuccessful, FailureMessage(result));
    }

    [Fact]
    public void Domain_depends_on_nothing()
    {
        var result = ApiTypes
            .That().ResideInNamespace("JxFinance.Domain")
            .ShouldNot().HaveDependencyOnAny(
                "JxFinance.Endpoints",
                "JxFinance.Infrastructure",
                "JxFinance.Common",
                "JxFinance.Extensions",
                "Microsoft.EntityFrameworkCore",
                "Microsoft.AspNetCore",
                "FastEndpoints")
            .GetResult();

        Assert.True(result.IsSuccessful, FailureMessage(result));
    }

    [Fact]
    public void Infrastructure_outside_background_jobs_does_not_depend_on_endpoints()
    {
        var result = ApiTypes
            .That().ResideInNamespace("JxFinance.Infrastructure")
            .And().DoNotResideInNamespace("JxFinance.Infrastructure.BackgroundJobs")
            .ShouldNot().HaveDependencyOnAny("JxFinance.Endpoints")
            .GetResult();

        Assert.True(result.IsSuccessful, FailureMessage(result));
    }

    [Fact]
    public void Common_does_not_depend_on_endpoints()
    {
        var result = ApiTypes
            .That().ResideInNamespace("JxFinance.Common")
            .ShouldNot().HaveDependencyOnAny("JxFinance.Endpoints")
            .GetResult();

        Assert.True(result.IsSuccessful, FailureMessage(result));
    }

    [Fact]
    public void A_tag_reaches_another_tag_only_through_its_interfaces_and_shared_types()
    {
        var tags = EndpointTags();
        Assert.Contains("Transactions", tags);

        var failing = tags
            .SelectMany(tag => ApiTypes
                .That().ResideInNamespaceMatching($@"^JxFinance\.Endpoints\.{tag}(\..+)?$")
                .ShouldNot().HaveDependencyOnAny([.. tags.Where(other => other != tag).SelectMany(other => new[] { $"JxFinance.Endpoints.{other}.Services", $"JxFinance.Endpoints.{other}.Mappers" })])
                .GetResult()
                .FailingTypes ?? [])
            .Select(type => type.FullName)
            .ToList();

        Assert.True(failing.Count == 0, $"Reach into another tag's Services or Mappers in: {string.Join(", ", failing)}");
    }

    [Fact]
    public void Tags_do_not_depend_on_each_other_in_a_cycle()
    {
        var tags = EndpointTags();
        var reaches = tags.ToDictionary(tag => tag, tag => TagsReachedFrom(tag, tags));
        Assert.NotEmpty(reaches["Dashboard"]);

        var cycles = tags
            .SelectMany(tag => reaches[tag]
                .Where(other => Reaches(reaches, other, tag))
                .Select(other => $"{tag} -> {other}"))
            .ToList();

        Assert.True(cycles.Count == 0, $"Tags in a dependency cycle: {string.Join(", ", cycles)}");
    }

    [Fact]
    public void Endpoints_validators_and_services_are_sealed()
    {
        var result = ApiTypes
            .That().ResideInNamespace("JxFinance.Endpoints")
            .And().AreClasses()
            .And().AreNotAbstract()
            .And().AreNotStatic()
            .Should().BeSealed()
            .GetResult();

        Assert.True(result.IsSuccessful, FailureMessage(result));
    }

    [Fact]
    public void No_type_derives_from_a_FastEndpoints_mapper()
    {
        var failing = ApiAssembly.GetTypes()
            .Where(type => BaseTypes(type).Any(IsFastEndpointsMapper))
            .Select(type => type.FullName)
            .ToList();

        Assert.True(failing.Count == 0, $"Layering violation in: {string.Join(", ", failing)}");
    }

    [Fact]
    public void Feature_mappers_are_static_classes()
    {
        var result = ApiTypes
            .That().ResideInNamespaceEndingWith(".Mappers")
            .And().AreNotNested()
            .Should().BeStatic()
            .GetResult();

        Assert.True(result.IsSuccessful, FailureMessage(result));
    }

    private static List<string> EndpointTags() =>
        [.. ApiAssembly.GetTypes()
            .Select(type => type.Namespace?.Split('.'))
            .Where(parts => parts is ["JxFinance", "Endpoints", _, ..])
            .Select(parts => parts![2])
            .Distinct()
            .Order(StringComparer.Ordinal)];

    private static List<string> TagsReachedFrom(string tag, List<string> tags)
    {
        var others = tags.Where(other => other != tag).ToHashSet();
        var reached = new List<string>();
        while (true)
        {
            var found = (ApiTypes
                    .That().ResideInNamespaceMatching($@"^JxFinance\.Endpoints\.{tag}(\..+)?$")
                    .ShouldNot().HaveDependencyOnAny([.. others.Select(other => $"JxFinance.Endpoints.{other}")])
                    .GetResult()
                    .FailingTypes ?? [])
                .Select(type => type.Explanation.Split("JxFinance.Endpoints.", 2)[1].Split('.')[0])
                .Where(others.Remove)
                .ToList();
            if (found.Count == 0)
            {
                return reached;
            }

            reached.AddRange(found);
        }
    }

    private static bool Reaches(Dictionary<string, List<string>> reaches, string from, string to)
    {
        var seen = new HashSet<string> { from };
        var queue = new Queue<string>([from]);
        while (queue.TryDequeue(out var tag))
        {
            if (tag == to)
            {
                return true;
            }

            foreach (var next in reaches[tag].Where(seen.Add))
            {
                queue.Enqueue(next);
            }
        }

        return false;
    }

    private static IEnumerable<Type> BaseTypes(Type type)
    {
        for (var baseType = type.BaseType; baseType is not null; baseType = baseType.BaseType)
        {
            yield return baseType;
        }
    }

    private static bool IsFastEndpointsMapper(Type type) =>
        type.Namespace == typeof(IMapper).Namespace && type.Name.Contains("Mapper", StringComparison.Ordinal);

    private static string FailureMessage(NetArchTest.Rules.TestResult result)
    {
        var failing = result.FailingTypes?.Select(type => type.FullName) ?? [];
        return $"Layering violation in: {string.Join(", ", failing)}";
    }
}
