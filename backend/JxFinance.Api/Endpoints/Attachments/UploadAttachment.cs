using JxFinance.Domain.Transactions;
using JxFinance.Endpoints.Attachments.Interfaces;
using JxFinance.Endpoints.Attachments.Shared;

namespace JxFinance.Endpoints.Attachments.UploadAttachment;

public sealed class UploadAttachmentRequest
{
    public Guid TransactionId { get; set; }

    public IFormFile File { get; set; } = default!;
}

public sealed class UploadAttachmentValidator : Validator<UploadAttachmentRequest>
{
    public UploadAttachmentValidator()
    {
        RuleFor(r => r.File).IsRequired();
    }
}

public sealed class UploadAttachmentSummary : Summary<UploadAttachmentEndpoint, UploadAttachmentRequest>
{
    public UploadAttachmentSummary()
    {
        Summary = "Attach a file to a transaction";
        Description = "Stores one receipt or document with the transaction. Send it as multipart/form-data "
            + "in the field file. JPEG, PNG, WebP and HEIC images and PDF documents are accepted, at most "
            + "10 MB each and 10 per transaction. The type is read from the file's first bytes, not "
            + "trusted from the upload: a declared type that disagrees with the content is refused. The "
            + "file is kept under a generated id; the name you sent is only shown back, with path parts, "
            + "control characters and reserved characters removed and an extension that matches the "
            + "content. On a shared account the household's activity log records the upload. Rate limited "
            + "to 30 calls per five minutes per client.";
        Params["transactionId"] = "The transaction id.";
        Params["file"] = "The file, at most 10 MB.";
        Responses[201] = "The stored file.";
        Responses[400] = "No file (required), an empty file (attachment.empty), a file over 10 MB "
            + "(attachment.tooLarge), a type that is not accepted (attachment.typeNotAllowed), or content "
            + "that does not match the declared type (attachment.contentMismatch).";
        Responses[404] = "No such transaction is visible to the signed-in user.";
        Responses[409] = "The transaction already has 10 files (attachment.limitReached).";
        Responses[413] = "The request body is larger than an attachment can be.";
        Responses[429] = "Too many calls from this client; wait and retry.";
    }
}

public sealed class UploadAttachmentEndpoint(IAttachmentService attachmentService)
    : Endpoint<UploadAttachmentRequest, AttachmentResponse>
{
    public const long MaxRequestBytes = TransactionAttachment.MaxFileBytes + (256 * 1024);

    public override void Configure()
    {
        Post(ApiRoutes.Transactions + "/{transactionId}/attachments");
        Group<AttachmentsGroup>();
        AllowFileUploads();
        MaxRequestBodySize(MaxRequestBytes);
        Throttle(hitLimit: 30, durationSeconds: 300);
        Description(d => d
            .ProducesCreated<AttachmentResponse>()
            .ProducesProblemDetails(404)
            .ProducesProblemDetails(409)
            .Produces(413)
            .Produces(429));
    }

    public override async Task HandleAsync(UploadAttachmentRequest req, CancellationToken ct)
    {
        await using var stream = req.File.OpenReadStream();
        var result = await attachmentService.UploadAsync(
            req.TransactionId,
            new AttachmentUpload(stream, req.File.FileName, req.File.ContentType, req.File.Length),
            ct);
        await Send.CreatedOrProblemAsync(result, attachment => $"{ApiRoutes.AttachmentsPath}/{attachment.Id}/content", ct);
    }
}
