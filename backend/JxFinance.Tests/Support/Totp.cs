namespace JxFinance.Tests.Support;

public static class Totp
{
    public static string GenerateCode(string base32Secret, DateTimeOffset? at = null)
    {
        var authenticator = new OtpNet.Totp(OtpNet.Base32Encoding.ToBytes(base32Secret));
        return at is null ? authenticator.ComputeTotp() : authenticator.ComputeTotp(at.Value.UtcDateTime);
    }
}
