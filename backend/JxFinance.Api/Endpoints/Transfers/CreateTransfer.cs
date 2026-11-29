using JxFinance.Common.Json;
using JxFinance.Common.OpenApi;
using JxFinance.Endpoints.Transfers.Interfaces;
using JxFinance.Endpoints.Transfers.Shared;

namespace JxFinance.Endpoints.Transfers.CreateTransfer;

public sealed record CreateTransferRequest(
    Guid FromAccountId,
    Guid ToAccountId,
    [property: Money] decimal Amount,
    DateOnly Date,
    string? Description,
    Currency? Currency = null,
    [property: Money] decimal? ReceivedAmount = null,
    Currency? ReceivedCurrency = null) : ITransferInput;

public sealed class CreateTransferValidator : TransferInputValidator<CreateTransferRequest>;

public sealed class CreateTransferSummary : Summary<CreateTransferEndpoint, CreateTransferRequest>
{
    public CreateTransferSummary()
    {
        Summary = "Create a transfer";
        Description = "Moves money from one of your accounts to another. Both balances change and "
            + "neither side counts as income or expense, so reports and budgets are left alone. The two "
            + "accounts must differ and both must be visible to you.";
        ExampleRequest = new CreateTransferRequest(Guid.Empty, Guid.Empty, 200.00m, new DateOnly(2026, 9, 12), "To savings");
        RequestParam(r => r.Amount, SummaryText.PositiveMoney);
        RequestParam(r => r.Date, "The date the money moved, as YYYY-MM-DD.");
        Responses[201] = "The transfer was created. The Location header points at it.";
        Responses[400] = "Validation failed, the accounts are the same, or one of them is not visible to you.";
    }
}

public sealed class CreateTransferEndpoint(ITransferService transferService)
    : Endpoint<CreateTransferRequest, TransferResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Transfers);
        Group<TransfersGroup>();
        Metadata(TokenWritable.Yes);
        Description(d => d.ProducesCreated<TransferResponse>());
    }

    public override async Task HandleAsync(CreateTransferRequest req, CancellationToken ct) =>
        await Send.CreatedOrProblemAsync(await transferService.CreateAsync(req, ct), transfer => transfer.Id, ct);
}
