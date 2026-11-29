using FluentValidation;
using JxFinance.Endpoints.Attachments.Shared;
using JxFinance.Endpoints.Attachments.UploadAttachment;
using JxFinance.Endpoints.Receipts.Interfaces;
using JxFinance.Endpoints.Receipts.Shared;

namespace JxFinance.Endpoints.Receipts.ReadReceipt;

public sealed class ReadReceiptRequest
{
    public Guid? AttachmentId { get; set; }

    public IFormFile? File { get; set; }

    public bool Force { get; set; }
}

public sealed class ReadReceiptValidator : Validator<ReadReceiptRequest>
{
    public ReadReceiptValidator()
    {
        RuleFor(r => r.AttachmentId).IsPresent().When(r => r.File is null);
        RuleFor(r => r.File).IsAbsent().When(r => r.AttachmentId is not null);
    }
}

public sealed class ReadReceiptSummary : Summary<ReadReceiptEndpoint, ReadReceiptRequest>
{
    public ReadReceiptSummary()
    {
        Summary = "Read a receipt and propose its items by category";
        Description = "Reads one receipt photo or PDF on this server and answers its merchant, date, total and items "
            + "for review; nothing leaves the installation and nothing in the ledger changes. Send multipart/form-data "
            + "with exactly one of attachmentId, a file already attached to a transaction the caller can see, or file, "
            + "a new JPEG, PNG, WebP, HEIC or PDF of at most 10 MB that is read but never stored. file may also be a "
            + "receipt e-mail saved as an HTML page (text/html, .html or .htm) or as a message (message/rfc822, .eml), "
            + "whose visible text, or a message's HTML part and else its text part, is read in reading order; such a "
            + "file cannot be attached. Photos are turned "
            + "upright, stripped of their metadata and read with Tesseract (Lithuanian and English); a PDF is read from "
            + "the text of its first 3 pages, and a PDF without text answers receipt.pdfWithoutText. Lines that look "
            + "like part of the receipt but cannot be read as an item come back in unreadLines. Each item gets the "
            + "category the caller chose for that name before (remembered), otherwise the category of the caller's "
            + "first matching categorization rule, otherwise none. A reading is kept per user and file content: "
            + "reading the same file again answers the stored reading with cached true, unless force is true. For an "
            + "uploaded file, candidates lists up to three visible unsplit expenses with the receipt's total, within "
            + "three days of its date. For a return receipt (result.isReturn) candidates is empty and refundOf names the "
            + "purchase it probably returns: the most recent visible expense whose payee key is the merchant's or starts "
            + "with it, of at least the returned total in the receipt's currency, dated up to 90 days before the receipt "
            + "and without this file attached; otherwise refundOf is null. result.address is the shop's address line from the receipt's header, when one "
            + "has a street number and a postcode or a known city. While the locations feature is on, an uploaded photo "
            + "whose EXIF carries a GPS position answers it as photoLatitude and photoLongitude, read before the metadata "
            + "is stripped and never stored with the reading; a PDF or an attached file answers null. "
            + "Needs the ReceiptReading feature switch. Rate limited to 30 calls per five "
            + "minutes per client.";
        Params["attachmentId"] = "An attached file to read; leave empty when sending file.";
        Params["file"] = "A new file to read, at most 10 MB: a photo, a PDF, or an HTML or .eml receipt e-mail; leave empty when sending attachmentId.";
        Params["force"] = "Read again even when a stored reading exists.";
        Responses[200] = "The reading.";
        Responses[400] = "Neither or both of attachmentId and file (required, value.mustBeEmpty), an attachment.* file "
            + "problem, receipt.unsupportedFile, receipt.pdfWithoutText, or receipt.unreadable when no item and no total "
            + "could be read or reading took longer than a minute.";
        Responses[404] = "The attachment is not visible to the caller, or the feature is switched off (feature.disabled).";
        Responses[409] = "This file is being read for the caller right now (conflict.busy).";
        Responses[413] = "The request body is larger than an attachment can be.";
        Responses[429] = "Too many calls from this client; wait and retry.";
        Responses[503] = "Tesseract or its Lithuanian and English language data is not installed on the server (receipt.engineUnavailable).";
    }
}

public sealed class ReadReceiptEndpoint(IReceiptService receiptService)
    : Endpoint<ReadReceiptRequest, ReceiptReadingResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Receipts + "/read");
        Group<ReceiptsGroup>();
        AllowFileUploads();
        MaxRequestBodySize(UploadAttachmentEndpoint.MaxRequestBytes);
        Throttle(hitLimit: 30, durationSeconds: 300);
        Description(d => d
            .ProducesProblemDetails(404)
            .ProducesProblemDetails(409)
            .Produces(413)
            .Produces(429)
            .ProducesProblemDetails(503));
    }

    public override async Task HandleAsync(ReadReceiptRequest req, CancellationToken ct)
    {
        await using var stream = req.File?.OpenReadStream();
        var upload = req.File is { } file && stream is not null
            ? new AttachmentUpload(stream, file.FileName, file.ContentType, file.Length)
            : null;
        await Send.OkOrProblemAsync(
            await receiptService.ReadAsync(new ReceiptSource(req.AttachmentId, upload, req.Force), ct),
            ct);
    }
}
