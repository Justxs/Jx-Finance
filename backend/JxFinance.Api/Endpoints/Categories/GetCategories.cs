using JxFinance.Endpoints.Categories.Interfaces;
using JxFinance.Endpoints.Categories.Shared;

namespace JxFinance.Endpoints.Categories.GetCategories;

public sealed class GetCategoriesSummary : Summary<GetCategoriesEndpoint>
{
    public GetCategoriesSummary()
    {
        Summary = "List categories";
        Description = "Returns your personal categories plus the shared categories of the households "
            + "you belong to. Each one carries its flow type, so the client can offer income categories "
            + "and expense categories separately.";
        Responses[200] = "The categories visible to the signed-in user.";
    }
}

public sealed class GetCategoriesEndpoint(ICategoryService categoryService)
    : EndpointWithoutRequest<IReadOnlyList<CategoryResponse>>
{
    public override void Configure()
    {
        Get(ApiRoutes.Categories);
        Group<CategoriesGroup>();
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await categoryService.GetAllAsync(ct), ct);
}
