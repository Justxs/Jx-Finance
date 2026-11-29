using JxFinance.Common;
using JxFinance.Common.OpenApi;

namespace JxFinance.Endpoints.Budgets;

public sealed class BudgetsGroup() : ApiGroup(ApiTags.Budgets, tokenReadable: true);
