using JxFinance.Common;
using JxFinance.Common.OpenApi;

namespace JxFinance.Endpoints.RecurringBills;

public sealed class RecurringBillsGroup() : ApiGroup(ApiTags.RecurringBills, tokenReadable: true);
