using JxFinance.Common;
using JxFinance.Common.OpenApi;

namespace JxFinance.Endpoints.Contacts;

public sealed class ContactsGroup() : ApiGroup(ApiTags.Contacts, tokenReadable: true);
