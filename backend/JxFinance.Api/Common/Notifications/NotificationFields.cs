using System.Globalization;

namespace JxFinance.Common.Notifications;

public static class NotificationFields
{
    public const int TitleMaxLength = 200;

    public static string Amount(decimal value) => value.ToString("0.00", CultureInfo.InvariantCulture);

    public static string Title(string? text) =>
        string.IsNullOrWhiteSpace(text) ? "—" : TextLimit.Cut(text, TitleMaxLength);
}
