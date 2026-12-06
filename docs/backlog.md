# Backlog and ideas

What is not done yet, from the [decisions](decisions/README.md), the [release checklist](release-checklist.md), the [feature walkthrough](features/README.md) and the end-to-end suite in `frontend/e2e`. Nothing here is a promise; each item needs its own scoped change. Size is a rough guess: S is days, M is a week or two, L is more.

## 1. Open release work

These come from the release checklist and block calling the current release verified.

### Run what has not run

Every feature from 2026-09-30 to 2026-10-02 was built while Docker was not running. Its integration and end-to-end tests were written afterwards and first ran, green, on 2026-10-02; what follows has still not run.

| Item | Note |
| --- | --- |
| `just verify-production` | Its new checks (exact CSP, `geolocation=(self)`, the read-only `maps` volume, a 404 for a missing tile file) have only been written, not run against the overlay |
| `just gen-check` and the CI jobs on the Gitea runner | Audit, `production-overlay` and client drift have never run on the runner |

### Real host and real inputs

| Item | Note |
| --- | --- |
| Production overlay on the real host | Certificate trust on client devices, real `SITE_ADDRESS` and `BIND_ADDRESS` |
| `--recover-admin` invoked inside the container | Only run on the host so far |
| Real outside services | A real SMTP server, a real Discord webhook, a real Telegram bot and group (confirm that the word joiner after `@` stops a mention and that a group upgraded to a supergroup is followed to its new id), camt.053 files from at least two banks, and real bank CSV and broker trade CSV exports for the formats added on 2026-09-29 and 2026-09-30; only fakes and fixtures so far |
| Receipt reading on real receipts | Five of the owner's receipts (Maxima e-mail and paper, Lidl, two IKI app screenshots) are fixtures since 2026-10-03, read from text; Tesseract in the API image has still only read fixtures. Read about fifteen more real receipts and screenshots through the running app, plus a few real invoices, and tune the parser from what it misses, including the address line [locations](features/transaction-locations.md#receipts) now reads |
| Attachment cleaning on real photos | A phone JPEG with GPS, a HEIC from an iPhone (no HEIC fixture exists, because Magick.NET cannot write one) and a large PNG, each uploaded and downloaded again with no position left |
| Passkeys on the real host | Only the end-to-end virtual authenticator so far; a phone, a laptop and a password manager against the real `SITE_ADDRESS` over trusted HTTPS |
| Double-entry journal in the real tools | The tests check `ledger.beancount` with the C# `JournalChecker`, and this machine had no Python `beancount`; run `bean-check` and open Fava once on a real member's download |
| Live prices against the real providers | With a free EODHD key, 10 EU ETFs and 2 EUR coins get a price for every weekday of the last month within two days and never more than 20 EODHD calls a day; with the switch off, the request log shows no call to EODHD or Kraken. The provider samples in the tests are shaped from the public docs, not recorded |
| API writes from real clients | A Home Assistant `rest_command` and an iOS Shortcut, each retried with the same `Idempotency-Key`, record exactly one transaction on the production overlay; register `/api/mcp` in one MCP client and read and record through it |
| Map and location on the real host | Extract `lithuania.pmtiles` as `docs/architecture/deployment.md` describes, mount it, and check that the map draws with only same-origin requests; "Use my location" on a phone over trusted HTTPS |
| Sankey contrast and totals | The money flow's link and node colours in both themes and all four palettes in Storybook's accessibility panel, and Saved equal to the Net stat on the seeded ledger |
| Bills calendar on real history | `just seed` now backdates its recurring entries, so its past months show paid occurrences, but only against rows the seeder wrote to match; check the paid matching on a real month of imported bank rows, whose descriptions and dates drift |
| Learned categories evaluated on the real ledger | Built on 2026-10-01 with its gate waived by the owner and the `LearnedCategories` switch off. Once the daily-use trial has six months and 1,500 categorized rows, run `--evaluate-categorizer` on the owner's ledger, record the numbers and the chosen constants in the [decisions](decisions/learned-categories.md), and only then decide whether to switch it on; see [Learned categories](features/learned-categories.md#not-evaluated-yet) |

### Paperwork and housekeeping

| Item | Note |
| --- | --- |
| Fresh verification pass | Evidence in Verification predates everything added from 2026-09-20 on, including the navigation hubs of 2026-09-28 and every feature of 2026-09-29, 2026-09-30 and 2026-10-01 |
| Sustained daily-use trial | Cannot be inferred from automated checks; month-end close, unusual amounts, the forecast, the monthly digest, settle-up, spreading, the calendar and live prices need at least one real month |

## 2. Decisions to review

Open questions of the plans built on 2026-09-29, 2026-09-30 and 2026-10-01 were answered while the owner was away, each with the plan's recommended or most conservative answer and recorded in its log. Each needs a keep or a change before the daily-use trial, so the trial runs on the answers the owner wants.

### Transactions, imports and receipts

| Area | Decided while away | Log |
| --- | --- | --- |
| Categories | Groups are one level of `ParentId`, rolled up by the client | [Categories](decisions/categories.md) |
| Categorization rules | A rule suggestion needs three rows in twelve months; an import confirm says nothing about suggestions | [Categorization rules](decisions/categorization-rules.md) |
| Payees | Payee names are personal rows keyed by `PayeeKey`; a chain's shops stay separate payees; since 2026-10-01 the statement's payee is stored and keys an imported row before its description, older rows are not re-keyed, the payee is read-only and rules still match the description only | [Reports](decisions/reports.md) |
| Bank import | Since 2026-10-01 a credit card account type that stores no limit or due date, reads "Owed", gets no forecast warning and starts a new mapping on the card style; a mapped CSV may have no header row: positions stored as text in the column map, no header proposed only when the first line holds a date | [Swedbank CSV import](decisions/swedbank-csv-import.md) |
| Transactions | No separate "Refunds" value in the type filter | [Transactions](decisions/transactions.md) |
| Spreading | Since 2026-10-02, at the owner's request, a spread can also end in the payment's month, for a bill paid in arrears: a `SpreadDirection` column beside a stored `SpreadFrom` and `SpreadUntil`, old rows filled by a startup step, recurring entries included, the CSV keeping only the months; since 2026-10-02 a split and a refund can be spread too, a split row sliced whole and each month's slice divided across its lines, a refund cut by its size, Record refund not copying the purchase's spread; since 2026-10-02 the import review can set a spread from a "Spread over months" link under the row's "Record as" picker, with the 3, 6 and 12 month presets only, a spread on a transfer or linked row answering `value.mustBeEmpty`; changing the ledger's date range drops the drill-through flag | [Transactions](decisions/transactions.md) |
| Transaction groups | A group can be created from one row through "Add to group…", because the phone has no multi-select; a group's dates and net cover its matching members; the gate was waived by the owner on 2026-10-01. Since 2026-10-02 a group can be shared with a household, as the owner asked: a shared group takes rows on the household's shared accounts whoever entered them (a row on a personal account answers `household.referenceNotShared`), any member adds, takes out and renames, only the owner shares, unshares and ungroups, unsharing takes out the rows other people entered, a row in someone else's personal group counts as taken while a stale group of a former member does not, and creating, adding and taking out are one summarising activity row each. Since 2026-10-02 the import review can also group, as the owner asked: the confirm carries the group, every row written as a transaction or linked to an entry joins it while transfers and duplicates do not, a new group takes the account's sharing, and a refused group rolls the import back | [Transaction groups](decisions/transaction-groups.md) |
| Quick add | The palette opens the filled-in add dialog rather than saving with an undo toast, handed over in history state; the account is the one this browser last saved a transaction on; `POST /api/transactions/suggest-category` lost its `LearnedCategories` gate so a rule answers with the switch off | [Interface](decisions/interface.md), [Learned categories](decisions/learned-categories.md) |
| Learned categories | A housemate's rows on a shared account train the model; refunds are neither trained on nor guessed for; the plan's 0.80 and 3 thresholds are kept until the evaluation | [Learned categories](decisions/learned-categories.md) |
| Possible duplicates | A pair is the same account, type, amount and currency within three days with the same payee key, or the same trimmed description when either has none; refunds and two rows of one import confirm never pair, split rows do; "Keep both" is a table keyed by the two ids that follows the rows' visibility, keeps every current pair of the row and is offered only under the filter; no feature switch; an open item of the month-end close, left out of the monthly digest | [Transactions](decisions/transactions.md), [Month-end close](decisions/month-end-close.md) |
| Bulk delete and move | One Undo restores a deleted selection through `POST /api/trash/restore-transactions` over its ids, with one ordinary trash entry per row and no batch id; refused rows are reported with their codes while the rest come back; a move changes only `AccountId` with no revaluation, imported, split and cross-account refund rows move, and a conversion fee, a household split whose payer does not own the account and a shared debt payment outside its household are refused per row; split rows and group members stay unselectable in the ledger though the API accepts them; neither is token-writable; one activity row per operation | [Transactions](decisions/transactions.md), [Trash and undo](decisions/trash-and-undo.md) |
| Locations | Off by default; with the switch off the place filter and search are ignored; "Use my location" fills a nearby name only into an empty field; the phone ledger shows no place; the map's two-month gate was waived by the owner on 2026-10-01 | [Transaction locations](decisions/transaction-locations.md) |
| Places list | The list and the rename live in a Places section at the end of the Tags page beside Payee names, read from `GET /api/transactions/places?own=true` rather than a new route; one rename operation for one place or several; only the caller's own rows change, `UpdatedAt` and the coordinates stay, a shared change is one summarising activity-log row; spellings matched in memory with `KeyOf` rather than `lower()` in SQL; not token-writable | [Transaction locations](decisions/transaction-locations.md) |
| Import inbox | `App:ImportInbox` read by a five-minute periodic job, on by default in Compose on a named `import_inbox` volume; a file belongs to the one account whose IBAN it or its subfolder names, a CSV only through an IBAN subfolder and exactly one of the owner's saved mappings (Swedbank CSV when none reads it); the waiting review is the stored file previewed again on Review, removed by the dialog after the confirm; failures go to `failed/` with a reason file listed by reading the folder; SHA-256 fingerprints and rows kept 90 days; left out of backups and the member download; one `importWaiting` notification per file | [Swedbank CSV import](decisions/swedbank-csv-import.md) |
| Receipt reading | A bottle deposit stays with its drink; the rest of that entry predates the move to Tesseract and is superseded | [Receipt reading](decisions/receipt-reading.md) |
| Receipt item search | Item names are read from the stored readings in SQL with no copy on the transaction, no new table and no backfill; only the caller's own readings count, so a partner finds a shared purchase only after reading its receipt; a file in the trash stops matching; the match shows the item name and the file's warranty date, never an amount; no diacritic folding, like the rest of the search | [Receipt reading](decisions/receipt-reading.md) |
| Tall receipt screenshots | A prepared image taller than 4000 pixels is read in parts of 2000 pixels overlapping by 150, fixed in pixels rather than as a ratio of the width, one Tesseract process per part; the height cap rises from 12000 to 16000; a seam drops the next part's lines up to the last of its first six that equals one of the previous part's last six lines of four characters or more, and the previous part's lines after it | [Receipt reading](decisions/receipt-reading.md) |
| Scanned receipt PDFs | Ghostscript from the distribution's `ghostscript` package (AGPL) renders a PDF without text through Magick.NET at a fixed 300 dots per inch, page by page, into the photo's preparation; rejected Poppler, PDFium and a per-page density. Whether it works is found out per scan: any render error, or every page white, answers the old `receipt.pdfWithoutText`, with no start-up probe, no readiness flag and no new error code | [Receipt reading](decisions/receipt-reading.md) |
| HTML and e-mail receipts | Read with MimeKit's `HtmlTokenizer` and `MimeMessage`, already referenced through MailKit, rather than AngleSharp, HtmlAgilityPack or a headless browser; `.eml` accepted beside `.html` and `.htm`, HTML part first, text part otherwise, attached files ignored; such a file is read for filling only and never becomes an attachment, so its reading goes after a day and its items stay out of the item report and search | [Receipt reading](decisions/receipt-reading.md) |
| Return receipts | A return fills one refund in the category of its largest returned amount rather than one per category or none; the reading answers `refundOf`, the latest visible purchase whose payee key is the merchant's or starts with it, of at least the returned total within 90 days and without the file attached, rather than an exact key, an exact amount or a list to choose from; the refund takes that purchase's description | [Receipt reading](decisions/receipt-reading.md) |
| Remembered receipt items | Listed at the end of the Categories page rather than the Tags page, by normalized key without a stored printed name; searched on the server, 100 most recently used with a total, no paging; forgetting hard-deletes one entry after a confirmation, with no undo and no forget-all per category; both routes stay under `/api/receipts`, closed to tokens | [Receipt reading](decisions/receipt-reading.md) |

### Planning, reports, investments and net worth

| Area | Decided while away | Log |
| --- | --- | --- |
| Budgets | Tag budgets as a second nullable column counting whole tagged expenses; steady-category suggestions cannot be dismissed and keep their thresholds | [Budgets](decisions/budgets.md) |
| Cash-flow forecast | No below-zero mark on the accounts table, and the plan's other open questions | [Cash-flow forecast](decisions/cash-flow-forecast.md) |
| Bills calendar | Every unconfirmed occurrence before today from the next due date on is Overdue; a month shows nothing before the entry was created; paid means a bank row matched within 5 days (2 for weekly); no iCal feed | [Recurring entries](decisions/recurring-bills.md) |
| Mark as done | A separate `POST /api/recurring-bills/{id}/skip` rather than an option on confirm; the paying row is linked to a tracked debt when the entry pays one, and nothing is linked otherwise; offered on the next due paid chip and in the row actions of overdue and due-this-week entries, with no confirmation dialog; not token-writable | [Recurring entries](decisions/recurring-bills.md), [Authentication](decisions/authentication.md) |
| Subscription totals | A new `GET /api/recurring-bills/totals` rather than a wrapped list or a flag on each entry; expenses and income summed apart, transfers left out, a weekly entry counted 52 times a year and a month as a twelfth of it, variable entries at the calendar's estimate, a currency without a fresh rate left out with "Partly estimated"; "Possibly cancelled" for an active expense entry whose last two past occurrences no row paid, with no dismiss, never on income, still counted in the totals | [Recurring entries](decisions/recurring-bills.md) |
| Goal progress | `PATCH /api/goals/{id}/progress` takes `currentAmount` or `delta`, exactly one, with a delta below zero refused rather than clamped; a funded goal answers the new `goal.notManual`; deltas on one goal serialise on its advisory lock; the route joins the token write allowlist as the only goal route, and `Idempotency-Key` now also covers token `PATCH`es; no quick action on the goal row | [Goals](decisions/goals.md), [Authentication](decisions/authentication.md) |
| Money flow | The chart's node is "Saved" while the year review's column reads "Kept" in English (both "Sutaupyta" in Lithuanian); only expense groups below zero feed Money back | [Reports](decisions/reports.md) |
| Exports | The member download re-imports into an empty member only; taking it leaves no notification | [Exports](decisions/exports.md) |
| Double-entry journal | A tracked debt payment's principal goes to the liability, so the journal's income statement differs from reports on purpose; an oversold account books only the lots the replay found; a split debt payment counts wholly as spending; depreciation is one posting dated today | [Exports](decisions/exports.md) |
| Reconciliation | Since 2026-10-01, at the owner's request, any currency an account holds is reconciled: the server accepts any supported currency, an account's month-close line is judged on its main currency alone and other currencies are muted notes that count toward nothing, and the entity's balance and currency became plain columns for the new key; the statement date starts on the last day of the previous month | [Reconciliation](decisions/reconciliation.md) |
| Exchange rates by hand | Hand rates live in their own `ManualExchangeRates` table and win over the ECB rate of the same date; a lookup takes each currency's newest rate and drops one more than five days older than the table's newest date, while the on-demand fetch follows the synced rates alone; saving or deleting a hand rate revalues, in one transaction under the reporting-currency lock, the rows dated from it to the day before the next rate of that currency and never after today, rolling back on a missing rate; the list shows 30 days of ECB rates plus every hand rate; no currencies outside the 30 of the enum | [Money and multi-currency](decisions/multi-currency.md) |
| Live prices | EODHD for stocks, ETFs and funds and Kraken for EUR crypto, Yahoo and Stooq rejected; a stale security is asked at most once a day; a first fetch of an EODHD symbol costs a second call for its currency; Find spends a call; a member's import clears a security's mapping | [Investments](decisions/investments.md) |
| Live prices, quote currency | Since 2026-10-01 EODHD's quoted currency is a nullable `PriceQuoteCurrency` column on the security, set by the first fetch and cleared with the mapping, rather than a table, Find writing it or the form sending it; Find's answers stay in memory until that first fetch | [Investments](decisions/investments.md) |
| Target allocation | One dimension at a time chosen by the member, kept per member on the server in `AllocationTargets` and replaced whole by a `PUT`, with no trash and a token-readable `GET`; shares add up to exactly 100 with two decimals and a held bucket without a share counts as 0%, with no unassigned remainder; a new amount fills the buckets furthest below target (value per point of target) up to one common level, computed in the browser and rounded to cents by largest remainders; the section now shows from one valued holding and drops closed positions | [Investments](decisions/investments.md) |
| Investment corporate actions | A symbol change is an entry naming both securities (`RelatedSecurityId`) that moves the oldest lots with their cost and dates, not an edit of the security and not two linked entries; holding checks replay the whole account; an Interactive Brokers issue change books one when its new row is another security, only takes over the identifiers when it is the same one, and stays skipped across currencies; a merger is one type for cash, shares or both, dividing the cost by a percentage typed, taken from the broker's value of the new shares, or unset and counted as 100%, and an imported merger accepts a new cost share and nothing else; a spin-off moves its optional cost share of each parent lot to a lot of the new security with the parent's date, counting 0% until set, and imported spin-offs are booked without one, the parent found by the ISIN in the description | [Investments](decisions/investments.md) |
| Net worth pace | The plain average change from the snapshot twelve months back (or the first, with at least 90 days) rather than a fitted line; the dashed line runs as far ahead as that window, at most a year; milestones are five amounts per browser in the preferences row, defaulting to the next two round numbers; a zero or falling pace says "Not reached at this pace"; dates stop at 50 years; computed in the browser on the whole net worth, whatever the household switcher shows | [Net worth](decisions/net-worth.md) |
| Debt overpayments | The schedule answers the shorter term and the lower payment in one response rather than through a `mode` parameter; the lower payment keeps the number of payments and is recomputed after every payment carrying an overpayment, so an extra each month lowers it every month, and a linear loan recomputes its principal part; `lowerPayment` is a summary without rows, and the table and charts keep the shorter-term plan | [Debt amortization](decisions/debt-amortization.md) |
| Debt balance history | Rows of `DebtBalanceEntries` written like asset valuations, the debt's amount and date staying the newest; existing debts filled by a startup step rather than migration SQL; add, edit and delete on the debt page, which every debt row now opens, without trash; the journal posts later balances against `Equity:Revaluation` | [Net worth](decisions/net-worth.md), [Exports](decisions/exports.md) |

### Accounts, households, notifications and the interface

| Area | Decided while away | Log |
| --- | --- | --- |
| Authentication | Deactivation deletes API tokens for good; attachments are not readable with a token; a passkey skips the authenticator code; one relying party name per installation | [Authentication](decisions/authentication.md) |
| API writes | A read-and-write token lives at most 90 days and reaches only transactions, transfers, bulk category and tags, recurring confirmations and, since 2026-10-01, goal progress; `Idempotency-Key` on POST and PATCH, kept 24 hours; API rows become `Imported` once a bank import matches them; group endpoints are not token-writable | [Authentication](decisions/authentication.md) |
| Households | Budgets, goals, recurring entries, assets and debts shareable with owner-only unshare and delete; settle-up's My share (2026-10-02, as the owner asked) is a per-browser toggle sending `share=mine`, counts a share of a split paid from an account the member cannot see on the split's date and in a category only they can see, and leaves household budgets at the household's figure; open balances count in net worth only for a member who opts in on the net worth page (2026-10-02, as the owner asked), as a receivable inside assets and a payable inside debts, kept per person and household and taken into snapshots from that day; a shared asset or debt counts in full for every member; only payments from accounts shared with the household can pay a shared debt; unlinking a debt payment is a soft delete purged after 30 days | [Households and sharing](decisions/households-and-sharing.md) |
| Money with people | People are personal `Contact` rows; a split with people is the household split's shape with the member's part on the split, one transaction split once with a household or with people; payments store only the payment, never a ledger row or a link to one, and a loan already in the ledger is a split the member leaves themselves out of; balances count in net worth only when the member opts in; deleting a person hides their history and the purge takes it, with any split left with nobody; on the Households page, token-readable, not audited | [Households and sharing](decisions/households-and-sharing.md) |
| Notifications | The monthly digest goes out on the first pass of days 1 to 5, at 08:00 local time or at startup; since 2026-10-01, at the owner's request, also per household: the scopes are chosen once for both channels and stored as two `AspNetUsers` columns, each scope is its own message read with the household active (personal records included), deduplicated by `RelatedId`, held back while `Households` is off | [Notifications](decisions/notifications.md) |
| Interface | Hide amounts masks with bullets that screen readers read out, leaves inputs, raw text, percentages and chart shapes visible, never turns itself on, and sits on the `p` key | [Interface](decisions/interface.md) |
| Member import across versions | A download from an older version is mapped column by column onto the current schema, with the startup backfills run after it, rather than migrated in a temporary schema; any migration EF lists is accepted; a newer download answers `import.newerVersion` and an unknown one `import.unknownVersion` | [Exports](decisions/exports.md) |

## 3. Gaps inside features that exist

| Feature | Gap | Size |
| --- | --- | --- |
| Investments | Stock dividends, rights issues and subscriptions, tender offers, delistings and the other corporate actions besides splits, symbol changes, mergers and spin-offs are only counted | M |
| Investments | Bonds by hand only; options, futures and short positions out of scope | L |
| Live prices | EODHD's free tier gives one year of history; Nasdaq Baltic shares and crypto priced outside EUR only through a price file | S each |
| Users | No forced password change after an administrator reset (rejected on 2026-09-19 unless done completely) | M |
| Settings | Installation-wide only; no per-user reporting currency (the ledger's rows per page became a per-browser choice on 2026-09-30) | L |
| Exchange rates | No currencies outside the supported list: only the 30 of the `Currency` enum, because a currency is an enum on the wire, in the generated client and in formatting, so adding one is a code change rather than a setting; a rate can be entered by hand since 2026-10-01 | S |
| Backups | On demand only; a scheduler and offsite copies were removed on 2026-09-05 and stay a deliberate decision | M, needs the decision reopened |
| Double-entry journal | Settle-up receivables are not modelled; no journal per household | M |
| Bills calendar | Matching by bank text can miss a renamed payee | S |
| Locations | The map needs the administrator to extract and mount a tile file by hand | S |
| Unusual amounts | The thresholds and the price-rise margin have not been tuned on real data | S, after the trial |

## 4. Deferred features named in the docs

| Feature | What it needs | Size |
| --- | --- | --- |
| PWA and offline | A service worker and an offline queue for new transactions; the manifest and icons already exist | L |
| Bank APIs | PSD2 aggregator; licensing and consent renewal make this costly for a household tool | L |

## 5. New ideas

Ordered by how much they would help daily use for the effort. Following the product direction, each one lives on a page that already exists rather than adding a page, and none sends data outside the installation. The ideas below have no plan yet; [Plans](plans/README.md) has none open.

| Idea | Why | Where | Size |
| --- | --- | --- | --- |

## 6. Technical follow-ups

| Item | Why | Size |
| --- | --- | --- |
| End-to-end receipt reading | The only flow of the 2026-10-01 coverage list without a spec: Fill from receipt needs a committed receipt image or text PDF in `frontend/e2e/fixtures`, and the backend tests build theirs in code with PdfSharp | S |
| Large-ledger timing | Seed about ten years and 100,000 rows across two members and time the ledger, a report with a comparison, the year review, the forecast, the calendar and both exports. Watch the newest reads: spread slices, the recurring history, place suggestions, the member download with its journal, the learned model's training (under 150 ms for a 500-row import preview with 10,000 training rows), and the ledger's union of rows and [groups](features/transaction-groups.md) against 300 ms at the 95th percentile under every sort with 200 groups | S |

| MCP for tokens | `/api/mcp` answers a token 403 `token.notAllowed` until `PersonalApiTokenGateMiddleware.Refusal` lets a route marked `McpRoute` through. Then add integration tests through the SDK client: the tools listed per access and feature switch, a read, a write named after the token in the activity log, and a browser session that lists none | S |

## Suggested order

1. Section 1's "Run what has not run", because the production overlay and the CI jobs have not checked the newest changes; fix what it finds before anything else.
2. The rest of section 1, because the release is not verified without it; the daily-use trial is also where the ideas above get confirmed or dropped.
3. Section 2 before the trial starts, so the trial runs on answers the owner chose rather than defaults picked while away.
4. The large-ledger timing from section 6, because it makes the verification pass cheaper to repeat.
5. During the trial, the small ideas that save daily effort: quick add, possible duplicates, marking a recurring occurrence as paid and finding a purchase by receipt item.
6. After six months of real data, the learned categories evaluation, then the decision on its switch.
