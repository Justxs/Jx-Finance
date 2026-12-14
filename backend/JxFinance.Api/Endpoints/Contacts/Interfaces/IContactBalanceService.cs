namespace JxFinance.Endpoints.Contacts.Interfaces;

public interface IContactBalanceService
{
    Task<IReadOnlyDictionary<(Guid ContactId, Currency Currency), decimal>> GetBalancesAsync(CancellationToken cancellationToken);

    Task<IReadOnlyList<Money>> GetOpenBalancesAsync(CancellationToken cancellationToken);
}
