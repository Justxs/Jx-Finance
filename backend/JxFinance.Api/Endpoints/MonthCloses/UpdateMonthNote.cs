using JxFinance.Domain.MonthCloses;
using JxFinance.Endpoints.MonthCloses.GetMonthReview;
using JxFinance.Endpoints.MonthCloses.Interfaces;
using JxFinance.Endpoints.MonthCloses.Shared;

namespace JxFinance.Endpoints.MonthCloses.UpdateMonthNote;

public sealed record UpdateMonthNoteRequest(string? Note);

public sealed class UpdateMonthNoteValidator : Validator<UpdateMonthNoteRequest>
{
    public UpdateMonthNoteValidator()
    {
        RuleFor(r => r.Note).HasMaxLength(MonthClose.NoteMaxLength);
    }
}

public sealed class UpdateMonthNoteSummary : Summary<UpdateMonthNoteEndpoint, UpdateMonthNoteRequest>
{
    public UpdateMonthNoteSummary()
    {
        Summary = "Change the note of a closed month";
        Description = "Replaces the note of the close in the household scope you are viewing, without touching its "
            + "snapshot. An empty note clears it.";
        ExampleRequest = new UpdateMonthNoteRequest("Two refunds still pending.");
        Params["month"] = "The month as YYYY-MM.";
        RequestParam(r => r.Note, "At most 1000 characters.");
        Responses[200] = "The month review with the new note.";
        Responses[400] = "Validation failed, or month.invalid.";
        Responses[404] = "The month is not closed in this scope.";
    }
}

public sealed class UpdateMonthNoteEndpoint(IMonthCloseService monthCloseService)
    : Endpoint<UpdateMonthNoteRequest, MonthReviewResponse>
{
    public override void Configure()
    {
        Put(GetMonthReviewEndpoint.Route + "/note");
        Group<MonthClosesGroup>();
        Description(d => d.ProducesProblemDetails(404));
    }

    public override async Task HandleAsync(UpdateMonthNoteRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await monthCloseService.UpdateNoteAsync(Route<string>("month")!, req.Note, ct), ct);
}
