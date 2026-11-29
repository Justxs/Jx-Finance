using JxFinance.Endpoints.Conversions.Interfaces;
using JxFinance.Endpoints.Conversions.Shared;

namespace JxFinance.Endpoints.Conversions.GetConversions;

public sealed class GetConversionsRequest : PagedRequest
{
    public Guid? AccountId { get; init; }
}

public sealed class GetConversionsSummary : Summary<GetConversionsEndpoint, GetConversionsRequest>
{
    public GetConversionsSummary()
    {
        Summary = "List currency conversions";
        Description = "Pages through conversions on accounts visible to you, newest first. Rate is the "
            + "bought amount divided by the sold amount.";
        RequestParam(r => r.AccountId, "Only conversions on this account.");
        Responses[200] = "A page of conversions.";
    }
}

public sealed class GetConversionsEndpoint(IConversionService conversionService)
    : Endpoint<GetConversionsRequest, PagedResponse<ConversionResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Conversions);
        Group<ConversionsGroup>();
    }

    public override async Task HandleAsync(GetConversionsRequest req, CancellationToken ct) =>
        await Send.OkAsync(await conversionService.GetPageAsync(req, ct), ct);
}
