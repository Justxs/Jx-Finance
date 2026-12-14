namespace JxFinance.Endpoints.Settings.Interfaces;

public interface IInstanceFlags
{
    Task MarkSetupPendingAsync(bool pending, CancellationToken cancellationToken);

    Task MarkDemoDataAsync(bool loaded, CancellationToken cancellationToken);
}
