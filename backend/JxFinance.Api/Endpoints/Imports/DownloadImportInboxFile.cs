using System.Net.Mime;
using JxFinance.Endpoints.Imports.Interfaces;

namespace JxFinance.Endpoints.Imports.DownloadImportInboxFile;

public sealed class DownloadImportInboxFileSummary : Summary<DownloadImportInboxFileEndpoint>
{
    public DownloadImportInboxFileSummary()
    {
        Summary = "Download a statement waiting in the import inbox";
        Description = "Answers the stored bytes of a waiting statement file exactly as the inbox received them, as an "
            + "attachment. The import dialog sends them to POST /api/import/preview to open the usual review.";
        Params["id"] = "The waiting statement's id.";
        Responses[200] = "The statement file.";
        Responses[404] = "No such statement is waiting for the signed-in user.";
    }
}

public sealed class DownloadImportInboxFileEndpoint(IImportInboxService inboxService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Get(ApiRoutes.ImportInbox + "/{id}/file");
        Group<ImportsGroup>();
        Description(d => d.ProducesFile(MediaTypeNames.Application.Octet).ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var result = await inboxService.OpenAsync(Route<Guid>("id"), ct);
        if (!result.TryGetValue(out var download))
        {
            await Send.ProblemAsync(result.Error, ct);
            return;
        }

        HttpContext.Response.Headers.XContentTypeOptions = "nosniff";
        await Send.BytesAsync(download.Content, download.FileName, MediaTypeNames.Application.Octet, cancellation: ct);
    }
}
