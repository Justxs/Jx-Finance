using JxFinance.Common;
using JxFinance.Common.OpenApi;

namespace JxFinance.Endpoints.Goals;

public sealed class GoalsGroup() : ApiGroup(ApiTags.Goals, tokenReadable: true);
