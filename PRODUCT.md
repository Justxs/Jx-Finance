# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The owner and the few people in their household. They are trusted, invited by an administrator, and already know what the product is for. Inside the app nobody arrives cold.

The one exception is the signed-out landing page at `/`. It also speaks to a stranger who found the open-source project and wants to know what it is, whether to run their own installation, and where the source lives. That page and the features page use plain words a non-bookkeeper understands, and persuade with facts, a sample ledger labelled as sample data and everyday examples, never with invented users or claims.

The main situation is a sit-down session at a desktop computer, weekly or monthly: import the bank statement (Swedbank CSV, camt.053 XML or any bank's CSV through a saved column mapping), review and categorize rows, record anything the bank did not see, then check balances, budgets, upcoming bills and reports. The phone is secondary and is used for the occasional quick entry or lookup.

## Product Purpose

Jx Finance is a self-hosted ledger for personal finances and small households. It records income, expenses, transfers, currency conversions, investments, assets and debts, and turns them into balances, budgets, goals, net worth and reports in one reporting currency. It never connects to a bank and never moves money.

Success is a ledger the household trusts: every figure is exact, every row can be traced and corrected, and a bookkeeping session ends with a clear answer to "where did the money go and are we on plan".

## Positioning

A private ledger that the household runs itself. Data stays in its own PostgreSQL database behind a loopback or private-network deployment. Entry is deliberate: manual rows or a reviewed CSV import, never an automatic bank feed. Shared accounts and categories let a household keep one set of books without giving up personal ones.

## Operating Context

- Bank statements are the main bulk input: Swedbank CSV, camt.053 XML from any bank that offers it, or the CSV of any other bank, card issuer or payment app through a column mapping saved once. Import is a review step: preview, row selection, category choice, transfer matching and duplicate detection.
- The installation has one reporting currency, EUR by default. Accounts have a main currency and can hold balances in any of 30 supported currencies; every transaction carries its own currency. Totals, budgets and reports are expressed in the reporting currency using the rate on each transaction's date: the ECB reference rate, synced daily when the administrator allows it, unless an administrator entered one by hand for that date. Entry accepts comma decimals. Dates and numbers follow the chosen locale.
- Investments are kept by hand or imported from an Interactive Brokers Flex Query, by file upload or daily through the Flex Web Service when a connection is saved. Cost basis is first-in-first-out; the last price comes from the broker, is set by hand or imported from a price file, or is fetched daily from a market data provider when an administrator switches that on. Holdings count toward the account's value, the dashboard total and net worth.
- The interface is English and Lithuanian. Lithuanian labels and bank descriptions are long and use diacritics (ą č ę ė į š ų ū ž).
- Recurring bills raise in-app reminders; confirming one creates the expense.
- Goals are updated by hand or follow a share of one account's balance. Net worth combines account balances with manually kept assets and debts.
- Reports cover custom date ranges. Exports are the filtered transactions as CSV and PDF, from Transactions and, for the report period, from Reports.
- Roles: an administrator creates users; members manage their own and shared books.

## Capabilities and Constraints

- Routes: dashboard, transactions, accounts (with transfers), categories, tags, rules, budgets, goals, recurring bills, net worth, investments, reports, month close, profile, households, users (admin), settings (admin), login, first-run setup, and the landing page that signed-out visitors see at `/`, with its public features page at `/features`. Month close is the Month tab of Reports (`/reports/month`). The sidebar groups them into hubs with tabs under the page title (Categories, Plan, Wealth, Reports) and one Settings page for everyone, whose Personal, Shared and Installation (admin) sections cover profile, households, users and settings. Bank statement import is not a route: it opens as a dialog from Transactions or Settings › Personal › Import data (provider list, then the statement review with bulk selection, bulk category and category recall). Investments can be switched off per installation.
- Light and dark themes are both first-class.
- The browser makes no third-party network requests. The Content-Security-Policy allows scripts, fonts and connections from the same origin only; fonts must be bundled. The only outbound traffic comes from the server, and only when an administrator enables it: the daily ECB rate sync, a saved Interactive Brokers Flex connection, notifications posted to the one Discord webhook an administrator saves and switches on, and the daily closing prices of held securities from EODHD and, for crypto priced in EUR, Kraken, once an administrator switches market prices on; the providers learn only the symbols of the securities held. Receipt reading makes no outbound call: photos and PDFs are read inside the API container.
- Places on transactions stay in the installation: names come from the household's own earlier places, never from a geocoding service, and the map of spending by place is drawn from a tile file the administrator puts on the server, served from the same origin. The `Permissions-Policy` allows geolocation for the site itself only (`geolocation=(self)`), and the position is asked for only when a member presses Use my location; the browser or the operating system may then ask its own network location service (Google, Apple or Microsoft) to find it, a request outside the page and its Content-Security-Policy.
- Learned category suggestions stay in the installation too: the model is trained inside the API for each request from the rows the member can see and is never stored or sent anywhere. It only suggests, a rule always wins over it, and its switch is off until an administrator turns it on.
- Out of scope for the product: bank APIs, per-user reporting currency, PWA/offline, scheduled or offsite backups.
- Frontend conventions that design work must respect: React Compiler (no manual memo hooks or effects), no code comments, function declarations, shadcn/ui components on Base UI, Storybook stories for every component.

## Brand Commitments

- Name: Jx Finance.
- Income reads green and expense reads red everywhere money is signed.
- The logo is the ledger bird, a bird carrying a receipt in its beak, followed by "Jx Finance" in the display face in the lockup. Assets live in `frontend/public` and `frontend/src/components/brand`; usage rules are in DESIGN.md.
- The brand typeface is Nunito; brand colors are Ledger Indigo and cream paper. The look is friendly and cartoon-soft: rounded, outlined cards with a solid drop edge and smooth motion.

## Evidence on Hand

- Deterministic fixtures and MSW handlers in `frontend/src/storybook` render every route with realistic Lithuanian household data, including empty, loading and error variants.
- Product documentation in `docs/`.
- No marketing material, testimonials or external users exist; none may be invented. The landing page links the GitHub repository (https://github.com/Justxs/Jx-Finance, MIT licence) and, when the installation shows it, the Ko-fi page.

## Product Principles

1. The numbers are the content. Amounts, balances and dates must be exact, aligned and the easiest thing on the screen to read.
2. Built for the bookkeeping session. Favor density, scanning and keyboard-friendly flows over first-impression spectacle.
3. Every figure is traceable. A total should lead to the rows behind it, and every row can be corrected.
4. Deliberate entry. Imports and destructive actions are reviewed before they change the ledger.
5. Private and self-contained. Nothing in the interface depends on an outside service; the optional outbound connections from the server are switched on deliberately and the ledger works without them.

## Accessibility & Inclusion

WCAG 2.1 AA contrast in both themes, full keyboard operation, visible focus, reduced-motion support, and money direction conveyed by sign as well as color. Layouts must hold Lithuanian string lengths without truncating meaning.
