namespace JxFinance.Domain.Notifications;

public readonly record struct NotificationId(Guid Value) : IStronglyTypedId<NotificationId>
{
    public static NotificationId From(Guid value) => new(value);

    public static NotificationId New() => new(Guid.CreateVersion7());

    public override string ToString() => Value.ToString();
}
