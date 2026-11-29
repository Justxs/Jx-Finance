using JxFinance.Common.OpenApi;
using JxFinance.Endpoints.Transfers.Interfaces;
using JxFinance.Endpoints.Transfers.Shared;

namespace JxFinance.Endpoints.Transfers.GetTransfers;

public sealed class GetTransfersRequest : PagedRequest
{
    public DateOnly? Date { get; init; }
}

public sealed class GetTransfersSummary : Summary<GetTransfersEndpoint, GetTransfersRequest>
{
    public GetTransfersSummary()
    {
        Summary = "List transfers";
        Description = "Returns a page of transfers between your own accounts, newest first. Transfers "
            + "are kept apart from transactions on purpose: moving money between your accounts is "
            + "neither income nor an expense and must not distort reports.";
        this.DescribePaging();
        RequestParam(r => r.Date, "Keep only transfers on this date, as YYYY-MM-DD.");
        Responses[200] = "A page of transfers with the total row count.";
    }
}

public sealed class GetTransfersEndpoint(ITransferService transferService)
    : Endpoint<GetTransfersRequest, PagedResponse<TransferResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Transfers);
        Group<TransfersGroup>();
    }

    public override async Task HandleAsync(GetTransfersRequest req, CancellationToken ct) =>
        await Send.OkAsync(await transferService.GetPageAsync(req, ct), ct);
}
