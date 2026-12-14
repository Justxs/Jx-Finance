using FluentValidation;
using JxFinance.Common.Json;
using JxFinance.Common.OpenApi;
using JxFinance.Domain.Households;
using JxFinance.Endpoints.Households.Interfaces;
using JxFinance.Endpoints.Households.Shared;

namespace JxFinance.Endpoints.Households.CreateSettlement;

public sealed record CreateSettlementRequest(
    Guid Id,
    Guid FromUserId,
    Guid ToUserId,
    [property: Money] decimal Amount,
    Currency Currency,
    DateOnly Date,
    string? Note = null,
    SettlementTransferRequest? Transfer = null,
    Guid? TransferId = null);

public sealed record SettlementTransferRequest(Guid FromAccountId, Guid ToAccountId);

public sealed class CreateSettlementValidator : Validator<CreateSettlementRequest>
{
    public CreateSettlementValidator()
    {
        RuleFor(r => r.FromUserId).IsRequired();
        RuleFor(r => r.ToUserId)
            .IsRequired()
            .NotEqual(r => r.FromUserId)
            .WithErrorCode(ErrorCodes.SettleUpSamePerson)
            .WithMessage("A payment needs two different members.");
        RuleFor(r => r.Amount).IsPositiveMoney();
        RuleFor(r => r.Currency).IsKnownEnum();
        RuleFor(r => r.Date).IsRequired();
        RuleFor(r => r.Note).HasMaxLength(Settlement.NoteMaxLength);
        RuleFor(r => r.TransferId).IsAbsent().When(r => r.Transfer is not null);
        RuleFor(r => r.Transfer!.FromAccountId).IsRequired().When(r => r.Transfer is not null);
        RuleFor(r => r.Transfer!.ToAccountId)
            .IsRequired()
            .NotEqual(r => r.Transfer!.FromAccountId)
            .WithErrorCode(ErrorCodes.TransferSameAccount)
            .When(r => r.Transfer is not null);
    }
}

public sealed class CreateSettlementSummary : Summary<CreateSettlementEndpoint, CreateSettlementRequest>
{
    public CreateSettlementSummary()
    {
        Summary = "Record that one member paid another";
        Description = "Records a payment between two members, which settles that much of their balance in the "
            + "payment's currency. You must be one of the two. Each must be a member of the household, or a former "
            + "member who still has an open balance there. With transfer, the ordinary transfer from an account "
            + "of the payer to an account of the payee is written in the same database transaction; both accounts "
            + "must be visible to you, owned by the right member and held in the payment's currency. transferId "
            + "links a transfer that already exists instead, under the same checks. Without either, only the "
            + "payment is stored and no account changes.";
        ExampleRequest = new CreateSettlementRequest(
            Guid.Empty,
            Guid.Empty,
            Guid.Empty,
            30.00m,
            Currency.Eur,
            new DateOnly(2026, 9, 29),
            "September groceries");
        Params["id"] = HouseholdSummaryText.Id;
        RequestParam(r => r.Amount, SummaryText.PositiveMoney);
        RequestParam(r => r.Transfer, "Also write a transfer between these two accounts.");
        RequestParam(r => r.TransferId, "Link this existing transfer instead of writing one.");
        Responses[201] = "The recorded payment.";
        Responses[400] = "Validation failed, a party is not a member, or an account is not visible, not owned by "
            + "the right member or in another currency.";
        Responses[403] = "You are neither the payer nor the payee.";
        Responses[404] = HouseholdSummaryText.NotFound;
        Responses[409] = "That transfer already settles another payment.";
    }
}

public sealed class CreateSettlementEndpoint(ISettlementService settlementService)
    : Endpoint<CreateSettlementRequest, HouseholdSettlementResponse>
{
    public override void Configure()
    {
        Post(ApiRoutes.Households + "/{id}/settlements");
        Group<HouseholdsGroup>();
        Description(d => d.ProducesCreated<HouseholdSettlementResponse>()
            .ProducesProblemDetails(403)
            .ProducesProblemDetails(404)
            .ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(CreateSettlementRequest req, CancellationToken ct) =>
        await Send.CreatedOrProblemAsync(
            await settlementService.CreateSettlementAsync(req, ct),
            settlement => settlement.Id,
            ct);
}
