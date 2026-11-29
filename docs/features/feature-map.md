# Feature map

Back to the [feature walkthrough](README.md). See also [system overview](system-overview.md), [core data model](core-data-model.md), [system diagrams](../architecture/diagrams.md).

The whole product on one page: every feature in the [feature list](README.md#feature-list), where it sits in the app, how money enters the ledger and what reads it, what a household shares, which switches and settings turn features on, which jobs work in the background and what leaves the installation. Each feature page has the detailed diagrams of its own mechanism; this page shows how the features fit together.

## All features at a glance

The 51 features grouped by what a member uses them for. The groups are the ones the diagrams below follow.

```mermaid
flowchart LR
    Root(("Jx Finance"))
    Root --> A0["Getting in"]
    A0 --> A0F0["First-run setup and guided setup"]
    A0 --> A0F1["Sign-in, sessions, lockout"]
    A0 --> A0F2["Two-factor authentication"]
    A0 --> A0F3["Passkeys"]
    A0 --> A0F4["User management"]
    A0 --> A0F5["Administrator recovery command"]
    A0 --> A0F6["Landing and features pages"]
    Root --> A1["Ledger"]
    A1 --> A1F0["Accounts"]
    A1 --> A1F1["Transactions, splits, refunds"]
    A1 --> A1F2["Transfers"]
    A1 --> A1F3["Multi-currency and conversions"]
    A1 --> A1F4["Categories"]
    A1 --> A1F5["Tags"]
    A1 --> A1F6["Payee names"]
    A1 --> A1F7["Transaction groups"]
    A1 --> A1F8["Transaction locations"]
    A1 --> A1F9["Receipts and attachments"]
    Root --> A2["Filling the ledger"]
    A2 --> A2F0["Bank statement import"]
    A2 --> A2F1["Categorization rules"]
    A2 --> A2F2["Learned categories"]
    A2 --> A2F3["Receipt reading"]
    A2 --> A2F4["Recurring entries"]
    A2 --> A2F5["Personal API tokens and MCP"]
    Root --> A3["Planning"]
    A3 --> A3F0["Budgets"]
    A3 --> A3F1["Goals"]
    A3 --> A3F2["Cash-flow forecast"]
    A3 --> A3F3["Debt amortization"]
    Root --> A4["Reviewing"]
    A4 --> A4F0["Dashboard"]
    A4 --> A4F1["Reports"]
    A4 --> A4F2["Month-end close"]
    A4 --> A4F3["Reconciliation"]
    A4 --> A4F4["Unusual amounts"]
    A4 --> A4F5["Monthly digest"]
    Root --> A5["Wealth"]
    A5 --> A5F0["Net worth, assets, debts"]
    A5 --> A5F1["Investments and tax summary"]
    A5 --> A5F2["Live security prices"]
    Root --> A6["Sharing"]
    A6 --> A6F0["Households and sharing"]
    A6 --> A6F1["Household settle-up"]
    A6 --> A6F2["Money with people"]
    A6 --> A6F3["Audit log"]
    Root --> A7["Telling the member"]
    A7 --> A7F0["Notifications"]
    A7 --> A7F1["Email"]
    A7 --> A7F2["Discord notifications"]
    A7 --> A7F3["Telegram notifications"]
    Root --> A8["Keeping data safe"]
    A8 --> A8F0["Trash and undo"]
    A8 --> A8F1["Backup and restore"]
    A8 --> A8F2["Data export per user"]
    A8 --> A8F3["CSV and PDF export"]
    Root --> A9["Running the installation"]
    A9 --> A9F0["Installation settings and switches"]
    A9 --> A9F1["Background jobs"]
    A9 --> A9F2["Interface, languages, themes"]
```

## Where each feature lives in the app

The sidebar groups pages into Ledger, Plan, Review and Manage, and folds related pages into hubs with tabs ([Interface](interface.md#navigation)). Each box names the features a page shows. Investments is the only page a feature switch removes from the sidebar; Users and Installation are shown only to an administrator.

```mermaid
flowchart TB
    subgraph Public["Signed out"]
        direction LR
        Landing["/ and /features<br/>landing and features pages"]
        Login["/login<br/>password, passkey, two-factor"]
        Setup["/setup<br/>first administrator"]
        Reset["/forgot-password, /reset-password, /verify-email<br/>email links"]
    end
    subgraph Ledger
        direction LR
        Dash["/dashboard<br/>dashboard cards, month-close prompt,<br/>getting started, cash flow, goals snapshot"]
        Tx["/transactions<br/>transactions, splits, refunds, groups,<br/>tags, places, attachments, receipt reading,<br/>unusual filter, learned suggestions,<br/>split with household or a person, exports"]
        Acc["/accounts<br/>accounts, transfers, conversions,<br/>reconciliation, cash-flow forecast"]
        subgraph CatHub["Categories hub"]
            Cat["/categories"]
            Tags["/tags<br/>tags, payee names, places"]
            Rules["/categorization-rules"]
        end
    end
    subgraph Plan["Plan hub"]
        direction LR
        Bud["/budgets"]
        Goals["/goals"]
        Rec["/recurring-bills<br/>list, calendar, subscription suggestions,<br/>cash-flow forecast"]
    end
    subgraph Review
        direction LR
        subgraph Wealth["Wealth hub"]
            NW["/net-worth<br/>assets, debts, history;<br/>/net-worth/debts/id amortization and payments"]
            Inv["/investments<br/>needs the Investments switch:<br/>portfolio, trades, prices, tax summary"]
        end
        subgraph Rep["Reports hub"]
            Reports["/reports<br/>summary, tags, payees, places and map"]
            Month["/reports/month<br/>month-end close"]
        end
    end
    subgraph Manage["Settings hub"]
        direction LR
        Profile["/profile, Personal<br/>account, security: 2FA, passkeys, API tokens;<br/>sessions, notifications, dashboard,<br/>appearance, trash, import and export"]
        HH["/households, Shared<br/>households, invitations, activity,<br/>settle-up, people outside the household"]
        Users["/users, Admin<br/>user management"]
        Inst["/settings, Admin<br/>general, feature switches, currencies,<br/>regional, defaults, notification providers,<br/>market prices, import inbox, backups"]
    end
    Public ~~~ Ledger
    Ledger ~~~ Plan
    Plan ~~~ Review
    Review ~~~ Manage
```

Outside the pages, the command palette, quick add and the keyboard shortcuts reach most of these screens ([Interface](interface.md)), and the notification bell in the sidebar foot shows what the background jobs found ([Notifications](notifications.md)).

## How money enters the ledger

Every transaction carries where it came from: `Manual`, `Imported` or `Api`. The bank import and quick add run the category suggestion chain, and the transaction form does too while LearnedCategories is on; a confirmed recurring entry and a write through a token bring their own category. Every way in is valued in the reporting currency by the same rules.

```mermaid
flowchart LR
    subgraph In["Ways in"]
        direction TB
        Form["Transaction form and quick add;<br/>the form asks only while LearnedCategories is on"]
        Receipt["Fill from receipt<br/>Tesseract in the API container,<br/>needs ReceiptReading"]
        Bill["Confirm a recurring entry"]
        Import["Bank statement import<br/>Swedbank, camt.053, CSV, OFX, MT940;<br/>uploaded or dropped in the import inbox"]
        Token["Script<br/>read and write API token, needs ApiTokens"]
        Split["Split with the household<br/>or with a person"]
    end
    subgraph Enrich["On the way in"]
        direction TB
        Chain["Category suggestion:<br/>rule, then recall of the same description,<br/>then the learned model if LearnedCategories is on"]
        Payee["Payee key from the statement payee<br/>or the description, shown under its payee name"]
        Tag["Tags from a rule"]
        Place["Place, needs Locations"]
        Value["Reporting amount at the day's rate"]
        Dup["Duplicate and refund detection<br/>in the import review"]
    end
    Ledger[("Transactions<br/>source Manual, Imported or Api")]
    Form --> Chain
    Receipt --> Form
    Bill --> Value
    Import --> Dup --> Chain
    Token --> Value
    Chain --> Payee --> Tag --> Value
    Form --> Place --> Value
    Value --> Ledger
    Split --> Shared[("Split expenses and contact splits<br/>next to the transaction")]
    Attach["Receipts and attachments"] -.-> Ledger
    Group["Transaction groups"] -.-> Ledger
```

Transfers between two accounts and currency conversions are rows of their own, not transactions, and the investment ledger keeps its own trades, dividends and fees ([Transfers](transfers.md), [Multi-currency](multi-currency.md), [Investments](investments.md)). The details of each way in are on [Transactions](transactions.md), [Bank statement import](bank-statement-import.md), [Receipt reading](receipt-reading.md), [Recurring entries](recurring-bills.md) and [Personal API tokens](personal-api-tokens.md).

## What reads the ledger

Most features store nothing of their own about money: they compute from the transactions, transfers, conversions and investment entries the caller can see, through the same ownership and household filters. The arrows point from what is read to what reads it.

```mermaid
flowchart LR
    Ledger[("Transactions, transfers,<br/>conversions")]
    Inv[("Investment entries<br/>and security prices")]
    Rates[("Exchange rates")]
    Plans[("Budgets, goals,<br/>recurring entries")]
    Wealth[("Assets, debts,<br/>valuations")]

    Ledger --> Balances["Account balances"]
    Rates --> Balances
    Inv --> Balances
    Balances --> Forecast["Cash-flow forecast"]
    Plans --> Forecast
    Ledger --> BudgetUse["Budget usage and alerts"]
    Plans --> BudgetUse
    Balances --> GoalProg["Goal progress"]
    Plans --> GoalProg
    Ledger --> Reports["Reports"]
    Ledger --> Unusual["Unusual amounts<br/>and subscription price rises"]
    Plans --> Unusual
    Ledger --> Amort["Debt payments and amortization"]
    Wealth --> Amort
    Balances --> NetWorth["Net worth and its daily snapshot"]
    Wealth --> NetWorth
    Ledger --> Settle["Household settle-up<br/>and money with people"]
    Balances --> Recon["Reconciliation"]

    Reports --> Dashboard["Dashboard cards"]
    Balances --> Dashboard
    BudgetUse --> Dashboard
    NetWorth --> Dashboard
    Forecast --> Dashboard
    GoalProg --> Dashboard
    Plans --> Dashboard

    Reports --> Close["Month-end close"]
    Recon --> Close
    Unusual --> Close
    Plans --> Close
    Close --> Digest["Monthly digest"]
    Reports --> Digest

    Ledger --> Exports["CSV and PDF export,<br/>data export per user"]
    Inv --> Tax["Yearly tax summary"]
```

## What a household shares

A household is the one unit of sharing. A member marks a shareable record as shared with one of their households, and every member sees it through the ordinary query filters; the rows that hang off an account follow the account. Everything a household's members change on shared records lands in its activity log. See [Households and sharing](households-and-sharing.md) and [Sharing and households](../architecture/sharing.md).

```mermaid
flowchart TD
    Owner["Owner invites an email address"] --> Invite["Invitation, waiting for an answer"]
    Invite -->|"accept"| HH["Household<br/>owners and members"]
    Invite -->|"decline or withdraw"| Gone["no membership"]
    HH --> Shareable
    subgraph Shareable["Shareable records: Scope Shared and a HouseholdId"]
        direction TB
        Acc["Accounts"]
        Cat["Categories and tags"]
        Plan["Budgets, goals, recurring entries"]
        Wealth["Assets and debts"]
        Grp["Transaction groups"]
    end
    Acc --> Follow["Transactions, conversions, investment entries,<br/>reconciliations: visible with the account"]
    Acc --> Both["Transfers: visible through either account"]
    HH --> HScoped["Household records: split expenses<br/>and settle-up payments"]
    HScoped --> Balance["Who owes whom"]
    Shareable --> Audit["Activity log of shared changes,<br/>kept 400 days"]
    HScoped --> Audit
    Switcher["Household switcher<br/>X-Active-Household"] -.->|"narrows every read"| Shareable
    Personal["Never shared: notifications, sessions, tokens,<br/>dashboard layout, month closes,<br/>people outside the household"] -.- HH
```

## Feature switches and installation settings

Five features have a switch an administrator flips in Settings › Installation › Features; with one off, its routes answer 404 `feature.disabled`, its jobs skip their pass and its screens hide. Everything else is always on. A few integrations are not switches but installation settings with an enabled flag of their own, or server configuration. See [Installation settings](installation-settings.md).

```mermaid
flowchart LR
    subgraph Switches["Feature switches"]
        direction TB
        SInv["Investments, on by default"]
        SRec["ReceiptReading, on by default"]
        STok["ApiTokens, off by default"]
        SLoc["Locations, off by default"]
        SLearn["LearnedCategories, off by default"]
    end
    SInv --> FInv["Investments page, tax summary,<br/>investment cash flow on the dashboard,<br/>BrokerSyncJob, PriceSyncJob"]
    SRec --> FRec["Fill from receipt"]
    STok --> FTok["Personal API tokens;<br/>the MCP tools, not yet reachable with a token"]
    SLoc --> FLoc["Places on transactions, place filter,<br/>expense by place and its map"]
    SLearn --> FLearn["Learned category guesses in the import,<br/>the form and Suggest categories"]

    subgraph Settings["Installation settings with their own enabled flag"]
        direction TB
        Smtp["Mail server"]
        Disc["Discord webhook"]
        Tele["Telegram bot and group"]
        Prices["Fetch closing prices daily"]
        Rates["Exchange-rate auto-sync"]
    end
    Smtp --> FMail["Password reset by link, address verification,<br/>notification emails"]
    Disc --> FDisc["Discord column in Notifications"]
    Tele --> FTele["Telegram column in Notifications"]
    Prices --> FPrices["PriceSyncJob fetches, with Investments on"]
    Rates --> FRates["ExchangeRateSyncJob fetches"]

    subgraph Config["Server configuration"]
        direction TB
        Inbox["App:ImportInbox folder"]
        Tiles["Map tile file in the maps volume"]
        Https["HTTPS or localhost"]
    end
    Inbox --> FInbox["ImportInboxJob and the import inbox section"]
    Tiles --> FTiles["Map view of expense by place"]
    Https --> FHttps["Passkeys"]
```

## Background jobs and notifications

Every job runs in the API process on its own schedule ([Background jobs](background-jobs.md)). The ones that find something a member should hear about write through `INotificationPublisher`, which adds the bell row and, in the same transaction, one outbox row per channel the member ticked for that kind; the outbox jobs then deliver. See [Notifications](notifications.md).

```mermaid
flowchart LR
    subgraph Producers["Jobs that notify"]
        direction TB
        JBill["RecurringBillReminderJob, 15 min"]
        JBud["BudgetAlertJob, hourly"]
        JUnu["UnusualAmountJob, 15 min"]
        JLow["LowBalanceJob, 6 h"]
        JWar["WarrantyReminderJob, 6 h"]
        JClose["MonthCloseReminderJob, 08:00, days 1 to 5"]
        JDig["MonthlyDigestJob, 08:00, days 1 to 5"]
        JInbox["ImportInboxJob, 5 min"]
    end
    JBill -->|"billDue"| Pub
    JBud -->|"budgetWarning, budgetExceeded"| Pub
    JUnu -->|"unusualAmount, unusualAmounts,<br/>recurringPriceRise"| Pub
    JLow -->|"lowBalance"| Pub
    JWar -->|"warrantyExpiring"| Pub
    JClose -->|"monthReadyToClose"| Pub
    JDig -->|"monthlyDigest"| Pub
    JInbox -->|"importWaiting"| Pub
    Pub["INotificationPublisher"] --> Bell["Notification row,<br/>the bell"]
    Pub --> EmailQ[("EmailMessages")]
    Pub --> ChatQ[("ChatMessages,<br/>Discord or Telegram")]
    EmailQ --> JMail["EmailOutboxJob, 1 min"] --> Smtp["SMTP server"]
    ChatQ --> JDisc["DiscordOutboxJob, 30 s"] --> Discord["Discord webhook"]
    ChatQ --> JTele["TelegramOutboxJob, 30 s"] --> Telegram["Telegram Bot API"]

    subgraph Keepers["Jobs that keep data current"]
        direction TB
        JSnap["NetWorthSnapshotJob, hourly:<br/>one net-worth point per user and day"]
        JRate["ExchangeRateSyncJob, 6 h:<br/>ECB rates from Frankfurter"]
        JBroker["BrokerSyncJob, daily, Investments:<br/>Interactive Brokers Flex statements"]
        JPrice["PriceSyncJob, 6 h, Investments:<br/>closing prices from EODHD and Kraken"]
        JRet["RetentionJob, 03:00:<br/>audit log, sessions, tokens, retry keys,<br/>inbox rows, trash, attachment files"]
    end
```

## What leaves the installation

The application never connects to a bank and never moves money. Every outside call belongs to one feature and stops when that feature or setting is off; receipt reading and the map stay inside the installation.

```mermaid
flowchart LR
    Jx["Jx Finance<br/>SPA, API, PostgreSQL"]
    subgraph Out["Outbound, each optional"]
        direction TB
        Frank["Frankfurter, ECB reference rates"]
        Ibkr["Interactive Brokers Flex Web Service"]
        Eod["EODHD and Kraken closing prices"]
        Smtp["SMTP server"]
        Disc["Discord webhook"]
        Tele["Telegram Bot API, sendMessage only"]
    end
    subgraph InSide["Inside the installation"]
        direction TB
        Tess["Tesseract in the API container"]
        Tiles["Map tiles served by Caddy"]
        Vol[("backups volume")]
        Folder[("import inbox folder")]
    end
    Member["Member in a browser"] -->|"cookie session"| Jx
    Script["Script, or later an AI client over MCP"] -->|"personal API token"| Jx
    Bank["Bank statement exports"] -.->|"files, uploaded or dropped"| Folder
    Folder --> Jx
    Jx -->|"multi-currency"| Frank
    Jx -->|"investments"| Ibkr
    Jx -->|"live prices"| Eod
    Jx -->|"email"| Smtp
    Jx -->|"Discord notifications"| Disc
    Jx -->|"Telegram notifications"| Tele
    Jx -->|"receipt reading"| Tess
    Jx -->|"backup and restore"| Vol
    Member -->|"place map"| Tiles
```

## How data is kept safe

Deleting is reversible for 30 days, every shared change is logged, and both the administrator and each member can take their data out. See [Trash and undo](trash-and-undo.md), [Audit log](audit-log.md), [Backup and restore](backup-and-restore.md) and [Data export per user](data-export-per-user.md).

```mermaid
flowchart TD
    Delete["Delete in any feature"] --> Soft["Soft delete and a trash entry"]
    Soft --> Undo["Undo toast, or restore from Settings, Personal, Trash"]
    Soft -->|"after 30 days"| Purge["RetentionJob purges the row and its files"]
    SharedChange["Change to a shared record"] --> Log["Activity log of the household"]
    Log -->|"after 400 days"| Prune["RetentionJob prunes"]
    Admin["Administrator"] --> Backup["Backup: every lasting table and attachment<br/>in the backups volume"]
    Backup --> Restore["Restore onto the installation"]
    Member["Member"] --> MyExport["Data export per user: a zip of own records,<br/>a Beancount journal, files if asked"]
    Member --> Csv["CSV and PDF of the filtered ledger,<br/>tax summary CSV"]
```
