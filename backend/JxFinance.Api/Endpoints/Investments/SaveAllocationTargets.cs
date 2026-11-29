using FluentValidation;
using JxFinance.Common.Json;
using JxFinance.Domain.Investments;
using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Shared;

namespace JxFinance.Endpoints.Investments.SaveAllocationTargets;

public sealed record SaveAllocationTargetsRequest(AllocationDimension Dimension, IReadOnlyList<AllocationTargetInput> Targets);

public sealed record AllocationTargetInput(string Key, [property: Quantity] decimal Share);

public sealed class SaveAllocationTargetsValidator : Validator<SaveAllocationTargetsRequest>
{
    public SaveAllocationTargetsValidator()
    {
        RuleFor(r => r.Dimension).IsKnownEnum();
        RuleFor(r => r.Targets).IsPresent();
        RuleFor(r => r.Targets)
            .Must(targets => targets is null || targets.Count <= AllocationTarget.MaxTargets)
            .WithErrorCode(ErrorCodes.CollectionInvalidSize)
            .WithMessage($"At most {AllocationTarget.MaxTargets} targets.");
        RuleForEach(r => r.Targets)
            .Must(target => target.Share is >= 0m and <= AllocationTarget.WholeShare && decimal.Round(target.Share, 2) == target.Share)
            .WithErrorCode(ErrorCodes.AllocationShareInvalid)
            .WithMessage("A share is a percentage between 0 and 100 with at most two decimals.");
        RuleForEach(r => r.Targets)
            .Must((request, target) => AllocationBucket.IsWellFormed(request.Dimension, target.Key))
            .WithErrorCode(ErrorCodes.AllocationBucketUnknown)
            .WithMessage("This is not a security type, currency or security id of the chosen dimension.");
        RuleFor(r => r.Targets)
            .Must(targets => targets is null || targets.Select(t => t.Key).Distinct(StringComparer.Ordinal).Count() == targets.Count)
            .WithErrorCode(ErrorCodes.AllocationBucketDuplicate)
            .WithMessage("Each bucket may have one target only.");
        RuleFor(r => r.Targets)
            .Must(targets => targets is null || targets.Count == 0 || targets.Sum(t => t.Share) == AllocationTarget.WholeShare)
            .WithErrorCode(ErrorCodes.AllocationSharesTotal)
            .WithMessage("The shares must add up to 100.");
    }
}

public sealed class SaveAllocationTargetsSummary : Summary<SaveAllocationTargetsEndpoint, SaveAllocationTargetsRequest>
{
    public SaveAllocationTargetsSummary()
    {
        Summary = "Replace your target allocation";
        Description = "Replaces every target you had with the ones sent, all in one dimension, so targets of another "
            + "dimension are dropped; an empty list removes your targets. Shares are percentages with at most two "
            + "decimals and add up to exactly 100. A bucket you hold without a target counts as a target of 0.";
        ExampleRequest = new SaveAllocationTargetsRequest(
            AllocationDimension.Type,
            [new AllocationTargetInput("etf", 70m), new AllocationTargetInput("bond", 20m), new AllocationTargetInput("stock", 10m)]);
        RequestParam(r => r.Dimension, "type, currency or security.");
        RequestParam(
            r => r.Targets,
            "Each bucket at most once: a security type such as etf, a currency such as eur, or a security id; at most 100.");
        Responses[200] = "The targets as stored, largest share first.";
        Responses[400] = "Validation failed: allocation.shareInvalid, allocation.sharesTotal, allocation.bucketUnknown "
            + "(also for a security id that does not exist) or allocation.bucketDuplicate.";
    }
}

public sealed class SaveAllocationTargetsEndpoint(IAllocationTargetService targets)
    : Endpoint<SaveAllocationTargetsRequest, AllocationTargetsResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Investments + "/allocation-targets");
        Group<InvestmentsGroup>();
    }

    public override async Task HandleAsync(SaveAllocationTargetsRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await targets.SaveAsync(req, ct), ct);
}
