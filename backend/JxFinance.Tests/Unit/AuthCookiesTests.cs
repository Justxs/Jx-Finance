using JxFinance.Infrastructure.Auth;
using JxFinance.Infrastructure.Configuration;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;

namespace JxFinance.Tests.Unit;

public sealed class AuthCookiesTests
{
    [Theory]
    [InlineData(true, false, true)]
    [InlineData(false, true, true)]
    [InlineData(true, true, true)]
    [InlineData(false, false, false)]
    public void Cookie_policy_preserves_https_and_the_deployment_setting(bool https, bool forceSecure, bool secure)
    {
        var http = new DefaultHttpContext();
        http.Request.IsHttps = https;
        var configuration = new ConfigurationManager { [ConfigKeys.SecureCookies] = forceSecure.ToString() };
        var expires = new DateTimeOffset(2026, 12, 31, 0, 0, 0, TimeSpan.Zero);

        var cookie = AuthCookies.Options(http, configuration, AuthCookies.RefreshTokenPath, expires);

        Assert.Equal(secure, cookie.Secure);
        Assert.True(cookie.HttpOnly);
        Assert.True(cookie.IsEssential);
        Assert.Equal(SameSiteMode.Strict, cookie.SameSite);
        Assert.Equal(AuthCookies.RefreshTokenPath, cookie.Path);
        Assert.Equal(expires, cookie.Expires);
    }
}
