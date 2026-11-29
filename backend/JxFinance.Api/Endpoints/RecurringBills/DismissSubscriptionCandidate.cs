using JxFinance.Common.Subscriptions;
using JxFinance.Endpoints.RecurringBills.Interfaces;

namespace JxFinance.Endpoints.RecurringBills.DismissSubscriptionCandidate;

public sealed record DismissSubscriptionCandidateRequest(Guid AccountId, string Description);

public sealed class DismissSubscriptionCandidateValidator : Validator<DismissSubscriptionCandidateRequest>
{
    public DismissSubscriptionCandidateValidator()
    {
        RuleFor(r => r.AccountId).IsRequired();
        RuleFor(r => r.Description).IsRequired().HasMaxLength(SubscriptionDescription.MaxLength);
    }
}

public sealed class DismissSubscriptionCandidateSummary : Summary<DismissSubscriptionCandidateEndpoint>
{
    public DismissSubscriptionCandidateSummary()
    {
        Summary = "Dismiss a subscription suggestion";
        Description = "Hides one suggested subscription for the signed-in user. The dismissal is stored "
            + "against the account and the normalized description the suggestion was grouped by, not against "
            + "the transactions behind it, so a new payment arriving in the same group does not bring the "
            + "suggestion back. Dismissing the same group twice changes nothing. It is a personal choice: "
            + "another member of the same household still sees the suggestion.";
        Responses[204] = "The suggestion will not be offered to you again.";
    }
}

public sealed class DismissSubscriptionCandidateEndpoint(ISubscriptionDetectionService detection)
    : Endpoint<DismissSubscriptionCandidateRequest>
{
    public override void Configure()
    {
        Post(ApiRoutes.RecurringBills + "/suggestions/dismiss");
        Group<RecurringBillsGroup>();
    }

    public override async Task HandleAsync(DismissSubscriptionCandidateRequest req, CancellationToken ct) =>
        await Send.NoContentOrProblemAsync(await detection.DismissAsync(req, ct), ct);
}
