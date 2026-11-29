using JxFinance.Endpoints.Tags.Interfaces;
using JxFinance.Endpoints.Tags.Shared;

namespace JxFinance.Endpoints.Tags.GetTags;

public sealed class GetTagsSummary : Summary<GetTagsEndpoint>
{
    public GetTagsSummary()
    {
        Summary = "List tags";
        Description = "Returns your personal tags plus the shared tags of the households you belong to, "
            + "by name. A tag has no flow type, so the same list serves income and expense. While a "
            + "household is active, the tags of the other households are left out, exactly as categories "
            + "are.";
        Responses[200] = "The tags visible to the signed-in user.";
    }
}

public sealed class GetTagsEndpoint(ITagService tagService)
    : EndpointWithoutRequest<IReadOnlyList<TagResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Tags);
        Group<TagsGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await tagService.GetAllAsync(ct), ct);
}
