using JxFinance.Endpoints.Tags.Interfaces;

namespace JxFinance.Endpoints.Tags.DeleteTag;

public sealed class DeleteTagSummary : Summary<DeleteTagEndpoint>
{
    public DeleteTagSummary()
    {
        Summary = "Delete a tag";
        Description = "Removes the tag and takes it off every transaction that carried it, the way "
            + "deleting a category leaves its transactions uncategorised. The transactions themselves, "
            + "their amounts, categories and split lines are untouched. Only the owner can delete a "
            + "shared tag. The transactions it was on are recorded, so the deletion is listed in the "
            + "trash and POST /api/trash/restore puts the tag back on them.";
        Params["id"] = "The tag id.";
        Responses[204] = "The tag is gone and no transaction carries it any more.";
        Responses[403] = "Only the owner can delete a shared tag.";
        Responses[404] = "No such tag is visible to the signed-in user.";
    }
}

public sealed class DeleteTagEndpoint(ITagService tagService) : DeleteEndpoint
{
    public override void Configure()
    {
        Delete(ApiRoutes.Tags + "/{id}");
        Group<TagsGroup>();
        Description(d => d.ProducesProblemDetails(403).ProducesProblemDetails(404));
    }

    protected override Task<Result<Guid>> DeleteAsync(Guid id, CancellationToken ct) =>
        tagService.DeleteAsync(id, ct);
}
