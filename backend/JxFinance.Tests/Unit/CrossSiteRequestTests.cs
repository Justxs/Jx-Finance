using JxFinance.Common.Errors;
using JxFinance.Common.Middleware;
using Microsoft.AspNetCore.Http;

namespace JxFinance.Tests.Unit;

public sealed class CrossSiteRequestTests
{
    public static TheoryData<string, string?, bool> Decisions => new()
    {
        { HttpMethods.Post, "cross-site", true },
        { HttpMethods.Post, "same-site", true },
        { HttpMethods.Put, "cross-site", true },
        { HttpMethods.Patch, "same-site", true },
        { HttpMethods.Delete, "cross-site", true },
        { HttpMethods.Post, "same-origin", false },
        { HttpMethods.Post, "Same-Origin", false },
        { HttpMethods.Post, "none", false },
        { HttpMethods.Post, null, false },
        { HttpMethods.Post, "", false },
        { HttpMethods.Get, "cross-site", false },
        { HttpMethods.Head, "same-site", false },
        { HttpMethods.Options, "cross-site", false },
    };

    [Theory]
    [MemberData(nameof(Decisions))]
    public void Changes_sent_from_another_site_are_refused(string method, string? fetchSite, bool refused)
    {
        Assert.Equal(refused, CrossSiteRequestMiddleware.IsRefused(method, fetchSite));
    }

    [Fact]
    public void The_refusal_is_access_forbidden()
    {
        Assert.Equal(ErrorCodes.AccessForbidden, CrossSiteRequestMiddleware.CrossSite.Code);
    }
}
