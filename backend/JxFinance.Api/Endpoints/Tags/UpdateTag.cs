using JxFinance.Endpoints.Tags.Interfaces;
using JxFinance.Endpoints.Tags.Shared;

namespace JxFinance.Endpoints.Tags.UpdateTag;

public sealed record UpdateTagRequest(Guid Id, string Name, Scope Scope, Guid? HouseholdId) : ITagInput;

public sealed class UpdateTagValidator : TagInputValidator<UpdateTagRequest>;

public sealed class UpdateTagSummary : Summary<UpdateTagEndpoint, UpdateTagRequest>
{
    public UpdateTagSummary()
    {
        Summary = "Update a tag";
        Description = "Renames a tag or moves it between personal and shared. A household member can "
            + "rename a shared tag; only its owner can change the sharing or delete it. The transactions "
            + "already marked with the tag keep it.";
        ExampleRequest = new UpdateTagRequest(Guid.Empty, "Holiday 2026", Scope.Personal, null);
        Params["id"] = "The tag id. Takes precedence over the id in the body.";
        Responses[200] = "The updated tag.";
        Responses[400] = "Validation failed, or the named household is not one of yours.";
        Responses[403] = "Only the owner can change the sharing of a tag.";
        Responses[404] = "No such tag is visible to the signed-in user.";
        Responses[409] = "The owner already has another tag with that name.";
    }
}

public sealed class UpdateTagEndpoint(ITagService tagService)
    : Endpoint<UpdateTagRequest, TagResponse>
{
    public override void Configure()
    {
        Put(ApiRoutes.Tags + "/{id}");
        Group<TagsGroup>();
        Description(d => d.ProducesProblemDetails(403).ProducesProblemDetails(404).ProducesProblemDetails(409));
    }

    public override async Task HandleAsync(UpdateTagRequest req, CancellationToken ct) =>
        await Send.OkOrProblemAsync(await tagService.UpdateAsync(req, ct), ct);
}
