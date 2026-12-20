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
| Sankey contrast and totals | The money flow's link and node colours in both themes and all four palettes in Storybook's accessibility panel, and Kept equal to the Net stat on the seeded ledger |
| Bills calendar on real history | `just seed` now backdates its recurring entries, so its past months show paid occurrences, but only against rows the seeder wrote to match; check the paid matching on a real month of imported bank rows, whose descriptions and dates drift |
| Learned categories evaluated on the real ledger | Built on 2026-10-01 with its gate waived by the owner and the `LearnedCategories` switch off. Once the daily-use trial has six months and 1,500 categorized rows, run `--evaluate-categorizer` on the owner's ledger, record the numbers and the chosen constants in the [decisions](decisions/learned-categories.md), and only then decide whether to switch it on; see [Learned categories](features/learned-categories.md#not-evaluated-yet) |

### Paperwork and housekeeping

| Item | Note |
| --- | --- |
| Fresh verification pass | Evidence in Verification predates everything added from 2026-09-20 on, including the navigation hubs of 2026-09-28 and every feature of 2026-09-29, 2026-09-30 and 2026-10-01 |
| Sustained daily-use trial | Cannot be inferred from automated checks; month-end close, unusual amounts, the forecast, the monthly digest, settle-up, spreading, the calendar and live prices need at least one real month |

## 2. Decisions to review

None are open. The answers chosen while the owner was away on 2026-09-29, 2026-09-30, 2026-10-01 and 2026-10-02 were reviewed on 2026-12-20, when the owner asked for all of them to be settled. All were kept except one: the money flow's leftover node now reads "Kept" in English, like the dashboard and the year review ([Reports](decisions/reports.md)). Each kept entry now says "kept at the owner's review of 2026-12-20" in its log. The daily-use trial is where any of them gets reopened.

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
3. The large-ledger timing from section 6, because it makes the verification pass cheaper to repeat.
4. During the trial, the small ideas that save daily effort: quick add, possible duplicates, marking a recurring occurrence as paid and finding a purchase by receipt item.
5. After six months of real data, the learned categories evaluation, then the decision on its switch.
