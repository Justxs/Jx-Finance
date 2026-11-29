using JxFinance.Common;
using JxFinance.Common.OpenApi;

namespace JxFinance.Endpoints.Reports;

public sealed class ReportsGroup() : ApiGroup(ApiTags.Reports, tokenReadable: true);
