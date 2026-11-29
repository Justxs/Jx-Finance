# Households and sharing

Back to the [feature walkthrough](README.md). See also [decisions](../decisions/households-and-sharing.md), [architecture: Sharing and households](../architecture/sharing.md).

Backend `Households`, page `/households`, listed as Households under Shared on the one Settings page (see [Installation settings](installation-settings.md#one-settings-page)), with its title and a small outline "Create household" button in a section header. Household roles (Owner, Member) are independent of application roles (Admin, Member). Accounts, categories and tags can be shared, and since 2026-09-30 budgets, goals and recurring entries too (see [Shared budgets, goals and recurring entries](#shared-budgets-goals-and-recurring-entries)), and assets and debts (see [Shared assets and debts](#shared-assets-and-debts)); since 2026-09-29 a member can also split an expense they paid with the household, which the other members see as a household record even when the account behind it is personal (see [Settling up](#settling-up)).

## Who sees what

```mermaid
flowchart TD
    Q["Query on an owned entity"] --> Filter{"EF query filter"}
    Filter -->|"UserId = current user"| See["visible"]
    Filter -->|"Scope Shared and household in the caller's memberships"| See
    Filter -->|"otherwise"| Hidden["invisible, answers 404"]
    Scoped["IAccountScoped: transactions, conversions, investment entries"] --> ViaAcc["visible when the account is visible"]
    Transfer["Transfer"] --> Either["visible through either account,<br/>edit and delete need both"]
    Plans["Shareable plans: budgets, goals, recurring entries"] --> Filter
    Wealth["Shareable assets and debts"] --> Filter
    Groups["Shareable transaction groups"] --> Filter
    Payment["Debt payment links"] --> ViaDebt["visible when the debt is visible"]
    Personal["Notifications, snapshots"] --> OwnerOnly["owner only"]
    Household["IHouseholdScoped: split expenses, settle-up payments"] --> Members["visible to current members<br/>of a living household"]
```

## The active household

A user who belongs to several households sees the union of everything shared with them. The switcher in the sidebar (and in the header on a phone) narrows that view to one household without changing a single record. It offers "Everything", which is the default and the behaviour described above, plus one entry per membership. It is hidden for a user with no household, and for an installation where the Households feature is switched off.

The choice lives in the browser, in the `jx-preferences` row, is forgotten when the session ends, and travels with every request as the `X-Active-Household` header. The server validates the header against the caller's memberships on each request and ignores anything it cannot confirm: an unparsable value, a household the caller left, a household they were never in, or any value at all while the Households feature is off. An ignored header means "Everything"; it never widens what the caller may see, so no request can reach a household the caller is not a member of.

A file download started from a plain link is the one request the browser makes without the header, because an `<a href>` carries no headers of its own. Those three routes — the transaction CSV, the transaction PDF and the investment tax summary CSV — therefore also read the scope from an `activeHousehold` query parameter; they carry `QueryHouseholdScope` endpoint metadata, which is what the middleware checks, so renaming a route cannot silently drop it. It is the same value, read by the same middleware, put through the same membership check, and it is read on those three routes only: on any other route the parameter is an ordinary unknown query string and is ignored. A request that carries both, as the PDF does because it goes through the API client and the client builds its URL the same way, must carry the same value in both; two different values are a confused client rather than a choice to make, so the request is refused with 400 `household.scopeMismatch` instead of one of the two being picked silently. A value that differs only by letter case counts as the same value.

A household id in a query string is the only scope value that travels that way. It is an opaque identifier of a household the caller is already a member of, it names no person and reveals nothing the caller could not see anyway, and a value that fails the membership check is dropped, so a copied link is worth no more than the session it is used in. Nothing else about the caller — no user id, no email, no filter over personal records — is ever put in an export URL.

```mermaid
flowchart TD
    Header["X-Active-Household header"] --> Both{"Both, and different?"}
    Query["activeHousehold query parameter<br/>on the three download routes"] --> Both
    Both -->|"yes"| Refuse["400 household.scopeMismatch"]
    Both -->|"no"| Check{"Membership of the caller?"}
    Check -->|"no, or unparsable, or feature off"| All["scope = Everything"]
    Check -->|"yes"| One["scope = that household"]
    All --> Filter["ShareableFilter in AppDbContext"]
    One --> Filter
    Filter --> Mine["own personal records: always visible"]
    Filter --> Same["shared records of the active household: visible"]
    Filter --> Other["shared records of another household: invisible"]
    Other --> Follows["their transactions, transfers,<br/>conversions and investment entries<br/>disappear with the account"]
```

The narrowing happens in one place, the shareable branch of `ApplyQueryFilters` in `AppDbContext`, so it reaches accounts, categories and tags, and through them everything that hangs off an account: transactions, transfers, currency conversions and investment entries. An endpoint cannot forget it, because an endpoint never writes the filter. The rules that follow from that:

- Personal records of the caller stay visible in every scope. A scope hides other households, not your own things.
- Writing follows reading. While a household is active, an account of another household is not a valid reference, so a transaction or transfer cannot be pointed at it and the attempt answers `reference.notFound` exactly as it does for an account belonging to somebody else.
- A transfer between accounts in two different households stays visible while either of its accounts is visible, which is the rule sharing already used. Under a scope you therefore still see the money leaving the household, but editing or deleting that transfer needs both accounts, so it answers 403 until the scope is widened back to Everything.
- The household list itself is never narrowed. `GET /api/households` answers every membership whatever the header says, otherwise the switcher could not offer a way back. It reads the members of every household it answers in one left join over memberships and users, rather than two queries per household; `GET /api/households/{id}` goes through the same code with a list of one.
- Creating a record while a household is active proposes that household on the forms that already ask for a scope (a new account, a new category). It is a default in an empty form, nothing more: editing an existing record keeps the scope that record has, and switching the scope never rewrites a stored record.
- Background jobs, the reminder and alert jobs, the broker sync, the snapshotter, backup and restore and the administrator recovery command run outside a request and keep the unscoped view. `ICurrentUser.ActiveHouseholdId` defaults to "no household", so anything that is not an HTTP request is unscoped by construction.
- Every export answers the scope of the screen it was started from. The CSV exports stay plain browser downloads and carry the scope in the URL; the PDF export goes through the API client and carries it in the header as well. The backup download is not scoped: a backup is the whole installation, taken by an administrator, and it is written and read outside the query filter exactly as the background jobs are.
- The [data export per user](data-export-per-user.md) is not scoped either: it answers "what is mine", not "what am I looking at", so it ignores the header and takes no `activeHousehold` parameter. An own account shared into a household other than the active one is still in it, and a partner's shared account never is.

## What only the owner sees

On every shared record — account, category, tag, budget, goal, recurring entry, asset, debt and transaction group — only its owner may delete it (archive an account, ungroup a group) or change its sharing. Since 2026-10-04 the screens offer those actions to the owner alone: every one of these responses carries `isMine`, true when the caller owns the record, and for a member who does not the row has no Delete, Archive or Ungroup and the edit form has no Visibility field. The member still edits every other field, and saving sends the record's sharing unchanged. The "Shared · household" tag on the row is what tells them it is shared. The server keeps answering 403 `access.forbidden` to a member who deletes or reshares anyway, and the app shows it as an error toast.

The Visibility field is one or two half-width fields, or none for a member who does not own the record or a user with no household, so the budget and goal forms keep their two-column rows even: when the visible fields come to an odd count, the budget form stretches Period and the goal form stretches Funding across the row.

## Shared budgets, goals and recurring entries

Since 2026-09-30 the budget, goal and recurring entry forms have the same Visibility field as accounts, categories and tags, shown only to a member of a household, and a shared row carries the "Shared · household" tag. They follow the same rules: every member of the household sees the record and can edit it, only its owner can change its sharing or delete it (see [What only the owner sees](#what-only-the-owner-sees)), and the switcher hides it while another household is active.

A shared record may only point at what every member can see, so its category, tag, funding account or accounts must be shared with the same household, and a shared recurring entry can pay only a debt shared with the same household. Anything else answers 400 `household.referenceNotShared` when it is saved. Unsharing a category or account later does not reach back: the plan stays shared and a member who can no longer see the category reads its name as "Unknown".

| Record | What sharing changes |
| --- | --- |
| Budget | its spending counts only the transactions on accounts shared with its household, whoever entered them, so every member sees the same figure; a personal budget still counts everything its owner can see. One budget per category or tag and period applies within each household, and separately among each member's personal budgets. Each member gets the 80% and 100% alerts of a shared budget |
| Goal | members see its progress and can update a manual goal's saved amount; a goal funded from an account needs a shared account |
| Recurring entry | members see it on the recurring page and in their cash-flow forecast and can confirm an occurrence, which posts to the shared account as them; the due reminder still goes to the owner only |
| Asset | counts in full in every member's net worth; members edit it and add or delete its valuations |
| Debt | counts in full in every member's net worth with one tracked balance; members edit it, add, edit or delete its recorded balances, and link, change or unlink its payments, from accounts shared with the same household only |

Deleting the household or removing its owner from it makes these records personal again, like the shared accounts, categories and tags, and restoring the household shares them back. Their changes appear in the household's activity log.

## Shared assets and debts

Since 2026-09-30 the asset and debt forms have the same Visibility field, and a shared asset or debt carries the "Shared · household" tag in the net worth lists and next to the title of its page. A new one proposes the active household, as the other forms do; a new debt has no payments yet, so that is always safe. The owner alone changes its sharing or deletes it; a member sees neither Delete nor the Visibility field (see [What only the owner sees](#what-only-the-owner-sees)).

A shared asset or debt counts in full in the net worth of every member who can see it, as a shared account does, rather than a share per member, so a shared mortgage and the flat it pays for count for both partners alike. The household switcher narrows the list and the total to one household like everything else. Any member who can see a shared asset adds or deletes its valuations, and any member who can see a shared debt records or deletes its balances, links a payment to it, changes its principal or unlinks it. The links follow their debt, so both partners see the same payments and the same tracked balance.

A shared debt can only be paid from an account shared with its household: linking by hand, the payment candidates and the payment a confirmed recurring entry links all keep to those accounts, so every member sees every payment. Sharing a debt whose linked payments sit on another account answers 400 `household.referenceNotShared`, and so does linking a payment from a personal account. A recurring entry, personal or shared, that pays a shared debt must use an account shared with the debt's household, and a shared recurring entry can only pay a debt shared with its own household. An account unshared after its payments were linked does not reach back: its payments stay linked and show among the debt's unavailable payments for the members who can no longer see them.

Each member's net worth snapshot stays the member's whole net worth. `GET /api/networth` under an active household answers the narrowed totals without writing, and then has the snapshotter store the whole figure, so the history, the dashboard and the month-end close keep reading the same series whatever the switcher shows.

## Shared transaction groups

Since 2026-10-02 the dialog that groups ledger rows has the same Visibility field, and a shared [transaction group](transaction-groups.md#personal-and-shared-groups) carries the "Shared · household" tag on its ledger row. Every member of the household sees it fold, can add rows that sit on accounts shared with the household, whoever entered them, and can take rows out or rename it; only its owner changes its sharing or ungroups it, so a member's row has no Ungroup and their Rename dialog no Visibility field. Making it personal again takes out the rows other members entered.

## Settling up

Since 2026-09-29 each household card has a Balances block: who owes whom for split expenses, per currency, and the fewest payments that would settle everyone, each with "Record payment". An expense is split from its row in the ledger ("Split with household"), equally, by shares or by exact amounts; the split keeps a copy of the date, description and amount, so the other members see it even when it was paid from a personal account they cannot see, while the link to the transaction stays with the payer. "Show shared expenses" lists the splits and the payments. The balances never enter reports or budgets, and enter net worth only for a member who turns on [Open balances](net-worth.md#open-settle-up-balances); [My share](household-settle-up.md#my-share) counts a split at the member's own share instead. A removed member stops seeing all of it, and the others keep seeing their balance and can still record a payment with them. The details are in [Household settle-up](household-settle-up.md).

Since 2026-10-01 the Households page also has a People section for money with people who have no login, such as a friend you lent money to or shared a dinner with: a running balance per person and currency, "Record payment", and "Split with a person" in the ledger row menu. These people are personal and never shared. The details are in [Money with people outside the household](money-with-people.md).

## Deleting and restoring a household

Deleting a household makes every account, category and tag shared into it personal to the member who owns it, and keeps the memberships. Since 2026-09-21 it first records the id of every one of those rows, archived and deleted ones included, beside a trash entry that reads `Family, 2 accounts, 5 categories, 1 tag`, so the owner who deleted it can undo it from the toast or restore it from the trash for 30 days. A restore brings the household back and shares into it again each recorded row that is still personal and still owned by a member; a row somebody has shared into another household since stays there. Only an owner can restore it, and nobody else sees the entry. While it is deleted, a stored active-household selection that names it is ignored by the middleware, so members see "Everything" rather than an empty scope, and after the restore the selection applies again. The details are in [Trash and undo](trash-and-undo.md#deletes-that-rewrite-other-rows).

## Who did what: the activity log

Since 2026-09-21 every change to what is shared into a household is recorded for its members: a transaction, transfer, conversion or investment entry on a shared account created, edited, deleted or restored, an account, category or tag shared, unshared, edited, deleted or restored, a member added, joining, leaving, removed or given another role, and the household renamed, deleted or restored. An edit keeps its changed fields with their old and new values as they read then, and an import or bulk edit is one row that counts what it touched. Personal records are never recorded. Each household card has "Show activity", with filters by member, kind and date; changing a filter or page keeps the current rows dimmed until the new ones arrive, through `useDeferredParams`, rather than dropping back to the skeleton. Only members can read it, and while one household is active the others' activity answers 404 like any other record of theirs. Rows are pruned after 400 days. The details are in [Audit log](audit-log.md).

```mermaid
flowchart LR
    Change["a member changes a shared record"] --> Save["the same SaveChanges"]
    Save --> Row["an AuditEvents row per household the record is shared into"]
    Personal["a personal record"] --> Save
    Save -.->|"no row"| Nothing["nothing logged"]
    Row --> Card["Activity on the household card, members only"]
```

## Inviting, removing and leaving

Since 2026-11-29 nobody is added to a household without saying yes. An owner invites an email address from the household card ("Invite"), in a dialog with labelled Email and Role fields, a line that says the person joins once they accept, and the usual Cancel and Invite footer. The invitation then shows under the members as "Waiting for an answer" with the role it offers, and the owner can withdraw it from its row after a confirmation. Members who are not owners see neither the button nor the pending rows. When the server refuses, for example because the address belongs to a member or already has an open invitation (409 `conflict.duplicate`), the reason stays under the form in a `FormError` and the form stays open.

The answer is the same whether or not a user has that address: an invitation to an address without an account is stored and waits like any other, so inviting never tells an owner who has an account. The invitation names the address, not a user, and is matched to whoever is signed in with that address when they open the Households page, so a person invited before their account exists finds it once an administrator creates the account with that address. Until they accept, the household sees none of their data and they see none of the household's.

The invited person sees an Invitations section at the top of the Households page: the household's name, who invited them and the role, with Decline and Accept. Accepting makes them a member with that role at once and says so in a toast; declining drops the invitation, and the owner may invite the address again. An invitation to a deleted household is hidden until the owner restores it. Invitations do not expire.

Since 2026-09-29 the owner confirms a removal first: the member's delete action on the household card opens a dialog that names the member and says they will stop seeing the household, and only "Remove" sends the request. There is no undo, because a membership does not go to the trash, but the owner can invite the same person again.

Since 2026-11-29 any member can also leave on their own with "Leave household" on the card, after a dialog that says they stop seeing what the others share and that what they shared becomes personal again. Leaving does exactly what a removal by an owner does, and the activity log reads it as "left the household" (joining reads "joined the household"). A household always keeps an owner, so the only owner sees no Leave button and the server answers 400 `household.lastOwner` if they try: they first make another member an owner or delete the household. When the household they left was the active one in the switcher, the switcher goes back to Everything.

Every membership and invitation change (a role change, a removal, leaving, inviting, withdrawing, accepting and declining) and deleting the household take the household's advisory lock (`LockAsync` on its id) inside their transaction. Since 2026-10-03 a role change and a removal check that the caller is an owner and that another owner remains only after taking it, so two owners demoting or removing each other at the same moment are serialized: the first wins, and the second, no longer an owner, answers 403 `access.forbidden`. Leaving checks for another owner under the same lock, so two owners leaving at once cannot leave the household without one. Inviting checks for an existing member or invitation under the lock, so it cannot slip past an acceptance in progress, and accepting or declining checks again under the lock that the invitation and its household still exist, so a withdrawal or a deletion that lands first wins and the answer is 404.

```mermaid
sequenceDiagram
    actor Owner as Household owner
    participant Api as HouseholdService
    participant Db as PostgreSQL
    Owner->>Api: DELETE /api/households/{id}/members/{userId}
    Api->>Db: begin transaction
    Api->>Db: MakePersonalAsync: the member's shared accounts, categories and tags become personal,<br/>archived and deleted ones included
    Api->>Db: delete the membership
    Api->>Db: commit
    Note over Api,Db: the removed member keeps their records,<br/>loses sight of other members' shared accounts and their history
    Api-->>Owner: 204
    Note over Owner: client refreshes households, categories, transfers,<br/>conversions, recurring bills and the ledger roots
    Note over Api,Db: the activity log gets one memberRemoved row,<br/>not one unshared row per account
```
