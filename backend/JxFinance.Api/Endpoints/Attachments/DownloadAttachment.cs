using JxFinance.Common.Attachments;
using JxFinance.Endpoints.Attachments.Interfaces;
using Microsoft.Net.Http.Headers;

namespace JxFinance.Endpoints.Attachments.DownloadAttachment;

public sealed class DownloadAttachmentSummary : Summary<DownloadAttachmentEndpoint>
{
    public DownloadAttachmentSummary()
    {
        Summary = "Download a file of a transaction";
        Description = "Streams the stored file with the content type detected at upload, always as an "
            + "attachment (Content-Disposition: attachment) with X-Content-Type-Options: nosniff and a "
            + "sandboxing Content-Security-Policy, so a browser never renders it as a page. An image "
            + "element may still show an image from this address, which is how thumbnails are drawn. "
            + "The ETag is the file's SHA-256; send it back in If-None-Match to get 304 instead of the "
            + "bytes.";
        Params["id"] = "The attachment id.";
        Responses[200] = "The file.";
        Responses[304] = "The copy you hold is current.";
        Responses[404] = "No such attachment is visible to the signed-in user, or its file is no longer stored.";
    }
}

public sealed class DownloadAttachmentEndpoint(IAttachmentService attachmentService) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Get(ApiRoutes.Attachments + "/{id}/content");
        Group<AttachmentsGroup>();
        Description(d => d
            .ProducesFile(
                AttachmentContent.Jpeg,
                AttachmentContent.Png,
                AttachmentContent.Webp,
                AttachmentContent.Heic,
                AttachmentContent.Pdf)
            .Produces(304)
            .ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var result = await attachmentService.OpenAsync(Route<Guid>("id"), ct);
        if (!result.TryGetValue(out var download))
        {
            await Send.ProblemAsync(result.Error, ct);
            return;
        }

        await using var content = download.Content;
        var headers = HttpContext.Response.Headers;
        var etag = new EntityTagHeaderValue($"\"{download.Sha256}\"");
        headers.CacheControl = "private, no-cache";
        headers.ETag = etag.ToString();
        headers.XContentTypeOptions = "nosniff";
        headers.ContentSecurityPolicy = "default-src 'none'; sandbox";

        if (HttpContext.Request.GetTypedHeaders().IfNoneMatch.Any(tag => tag.Compare(etag, useStrongComparison: false)))
        {
            await Send.StatusCodeAsync(StatusCodes.Status304NotModified, ct);
            return;
        }

        await Send.StreamAsync(content, download.FileName, download.SizeBytes, download.ContentType, cancellation: ct);
    }
}
