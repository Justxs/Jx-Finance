using System.Globalization;
using System.Text;
using FluentValidation;
using JxFinance.Endpoints.Investments.Interfaces;
using JxFinance.Endpoints.Investments.Shared;

namespace JxFinance.Endpoints.Investments.SaveBrokerConnection;

public sealed record SaveBrokerConnectionRequest(
    string QueryId,
    string? Token = null,
    Guid? FundingAccountId = null,
    bool IsEnabled = true)
{
    public Guid AccountId { get; init; }

    private bool PrintMembers(StringBuilder builder)
    {
        builder.Append(
            CultureInfo.InvariantCulture,
            $"QueryId = {QueryId}, Token = {SecretText.Hidden}, FundingAccountId = {FundingAccountId}, "
            + $"IsEnabled = {IsEnabled}, AccountId = {AccountId}");
        return true;
    }
}

public sealed class SaveBrokerConnectionValidator : Validator<SaveBrokerConnectionRequest>
{
    public SaveBrokerConnectionValidator()
    {
        RuleFor(r => r.QueryId).IsRequired().HasFormat("^[0-9]{1,20}$").WithMessage("The query id is the number shown next to your Flex Query.");
        RuleFor(r => r.Token).HasFormat("^[0-9]{6,64}$").When(r => !string.IsNullOrEmpty(r.Token))
            .WithMessage("The token is the number Interactive Brokers shows when you enable the Flex Web Service.");
        RuleFor(r => r.FundingAccountId).DiffersFrom(r => r.AccountId).WithMessage("The funding account must be a different account.");
    }
}

public sealed class SaveBrokerConnectionSummary : Summary<SaveBrokerConnectionEndpoint, SaveBrokerConnectionRequest>
{
    public SaveBrokerConnectionSummary()
    {
        Summary = "Connect an account to the Interactive Brokers Flex Web Service";
        Description = "Stores the Flex Query id and token so the server can download the report once a day and on "
            + "demand. The token is encrypted at rest. Leave Token empty to keep the stored one.";
        RequestParam(r => r.Token, "Required the first time; optional afterwards.");
        Responses[200] = "The saved connection.";
        Responses[400] = "Validation failed or the account is not yours.";
    }
}

public sealed class SaveBrokerConnectionEndpoint(IBrokerImportService importService)
    : Endpoint<SaveBrokerConnectionRequest, BrokerConnectionResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Investments + "/connections/{accountId}");
        Group<InvestmentsGroup>();
    }

    public override async Task HandleAsync(SaveBrokerConnectionRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await importService.SaveConnectionAsync(req, ct), ct);
}
