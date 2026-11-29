# Installation settings and feature switches

Back to the [feature walkthrough](README.md). See also [decisions](../decisions/installation-settings.md), [architecture: Installation settings](../architecture/installation-settings.md).

Backend `Settings`, page `/settings` with sections `general`, `features`, `currencies`, `regional`, `defaults`, `notificationProviders`, `marketPrices`, `importInbox` and `backups`, shown under Installation on the one Settings page described [below](#one-settings-page). Administrators only; `GET /api/settings/public` is anonymous and carries only the name, the default language, whether this installation can send email and whether its Discord channel is set up.

```mermaid
flowchart TD
    Save["PUT /api/settings"] --> Svc["SettingsService"]
    Svc --> Row[("InstanceSettings row, Id 1")]
    Svc --> Store["IInstanceSettingsStore: immutable snapshot replaced,<br/>no restart needed, assumes one API process"]
    Store --> Gate["FeatureGateMiddleware: RequiresFeature on the endpoint group"]
    Store --> Jobs["PeriodicJob.RequiredFeature: investment jobs only"]
    Store --> Clock["SystemClock: time zone"]
    Store --> Rates["ExchangeRateService: reporting currency, enabled currencies"]
    Client["useSettings, non-suspense, falls back to everything on"] --> Nav["Sidebar, hub tabs and Settings sections hide disabled features"]
    Client --> Before["requireFeature in beforeLoad: redirect to the dashboard"]
    Client --> Cur["CurrencySelect: usable currencies plus the record's own;<br/>renders nothing when only one is usable"]
```

Five features keep a switch, because each is a choice an installation makes on purpose: it needs software on the server, records where members pay, lets scripts in, guesses categories, or adds a whole investing area. Every other feature is always on. Each switch is declared by the endpoint groups under these prefixes (`ApiGroup(tag, Feature.X)`) or on the endpoint itself; `FeatureGateTests` keeps them and the prefixes in step.

| Feature switch | Default | Route prefixes gated | Also stops |
| --- | --- | --- | --- |
| `Investments` | on | `/api/investments` | broker sync job, price sync job, the Market prices section; investment rows in the trash; holdings in net worth and investment income in reports |
| `ReceiptReading` | on | `/api/receipts` | the Fill from receipt action in the transaction form, through `receiptReadingReady`; the receipt items in ledger search and in reports |
| `ApiTokens` | off | `/api/auth/tokens` (its own group, `ApiTokensGroup`, inside the ungated Auth prefix) | every request made with a personal API token, which answers 404 `feature.disabled` from `PersonalApiTokenGateMiddleware`; the Personal API tokens section in Settings › Personal › Security |
| `Locations` | off | `/api/transactions/places`, declared on the endpoint | the place, latitude and longitude of transaction responses, which read as null, and of writes, which leave the stored values alone; the `place` filter and the search by place, which are ignored; `expenseByPlace` in reports, which is empty; the photo position of a receipt reading; the Place field, the place filter and chip and the Expense by place section |
| `LearnedCategories` | off | `/api/transactions/uncategorized-suggestions`, declared on the endpoint; `/api/transactions/suggest-category` stays open and leaves the learned guess out | the learned guess in the import preview; the category chip in the transaction form and Suggest categories in the ledger |

`ReceiptReading` has no settings of its own: `GET /api/settings` answers `receiptReadingReady`, true when the switch is on and Tesseract is installed where the API runs, and the transaction form shows the action only then. See [Receipt reading](receipt-reading.md#when-the-action-is-offered).

`ApiTokens` starts off (`FeatureFlags.Default`): an administrator decides whether scripts may reach the installation at all. With it off the token rows are kept, and every token works again when it is switched back on. See [Personal API tokens](personal-api-tokens.md).

`Locations`, shown as **Places**, starts off as well, because it records where members pay. It gates a route inside the ungated Transactions prefix, on the endpoint itself. With it off every stored place and position stays in its columns and comes back when it is switched on. See [Transaction locations](transaction-locations.md#the-switch).

`LearnedCategories` starts off too, because guessing categories is a choice an installation makes, and because the model has not been evaluated on a real ledger yet. It gates its route on the endpoint, inside the ungated Transactions prefix. See [Learned categories](learned-categories.md#the-switch).

Budgets, goals, recurring entries, net worth, reports, import, households, multi-currency, categorization rules, unusual amounts, month close, attachments, payee names, people and the cash-flow forecast have no switch since 2026-11-29; their jobs always run and their screens are always listed. The enabled currencies still decide which currencies can be used.

The mail server is an installation setting that is not part of this form and not a feature switch. It has its own admin-only pair, `GET` and `PUT /api/settings/smtp`, and its own `enabled` flag, because `GET /api/settings` is readable by every signed-in user and an SMTP user name is a credential; because one save of the main form would have to either resend the password or lose it; and because `forgot-password`, `reset-password` and `verify-email` must keep answering even when sending is switched off, so gating them in `FeatureGateMiddleware` would break links that were already mailed. See [Email](email.md).

Discord follows the same pattern for the same reason: a delivery channel is a setting, a feature switch hides screens. `InstanceSettings.Discord.Enabled` and the installation's one webhook, `Discord.ProtectedSecret`, are read through `GET /api/settings/discord` and written through `PUT /api/settings/discord`, both admin-only, and `POST /api/settings/discord/test` checks the channel. The snapshot and `GET /api/settings/public` carry `discordEnabled`, which is true only while the switch is on and a webhook is saved. Turning it off stops `DiscordOutboxJob` from claiming and the publisher from queuing, and leaves the webhook and every member's ticked kinds in place; the profile's Discord column is hidden until the channel is set up again, and rows queued before the switch went off are pruned after 7 days rather than posted late. See [Discord notifications](discord-notifications.md).

Telegram, since 2026-10-03, is the same again: `InstanceSettings.TelegramEnabled`, the protected bot token and the group's chat id behind admin-only `GET` and `PUT /api/settings/telegram` and `POST /api/settings/telegram/test`, and `telegramEnabled` in the snapshot and the public settings, true only while the switch is on and both a token and a chat id are saved. See [Telegram notifications](telegram-notifications.md).

The mail server, Discord and Telegram share one section, "Notification providers" ("Pranešimų teikėjai") (`/settings?section=notificationProviders`, `features/settings/notification-providers-section`, icon BellRing). It is a titled section with three tabs, Email, Discord and Telegram, Email first; the tabs are Base UI tabs left uncontrolled, and the inactive panel is unmounted. The Email tab holds `SmtpSection`, the Discord tab `DiscordSection` and the Telegram tab `TelegramSection`, each a description and its own form with its own Save. The command palette offers one entry for it, `page-settings-notification-providers`. Each tab's test and save row is `ChannelActions` and its delivery line `DeliveryStatus`, both in `features/settings`.

Every settings save goes through `StoredSettings.UpdateAsync`, one transaction over the singleton row. The Discord webhook and Telegram token ciphertexts and `TelegramChatId` are concurrency tokens, and the Telegram outbox writes `TelegramChatId` itself when it follows a group to a supergroup, so a save that finds the row changed underneath it answers 409 `conflict.stale` and saves nothing, rather than a 500.

Market prices follow the same pattern for a third reason: an outside service's key is a credential. `InstanceSettings.PriceSyncEnabled` and the encrypted EODHD key are written through their own admin-only `PUT /api/settings/market-prices`, read through `GET /api/settings/market-prices` together with the last run, the EODHD calls left today and the failed securities, and `POST /api/settings/market-prices/sync` is Fetch now. The switch is carried in the snapshot for `PriceSyncJob`, and off by default: `App:MarketPrices:Enabled` only seeds a new installation. The section is listed in the navigation only while `Investments` is on. See [Live security prices](live-prices.md#settings--installation--market-prices).

Turning a feature off deletes nothing; turning it on brings the data back. `/api/notifications` is deliberately not in the table: the notification channel belongs to no single feature, so it answers whatever is switched on, and notifications already raised stay listed and countable after their producer is switched off.

`/api/tags` is not in the table either, and neither is `/api/transactions/bulk-tags`. A tag is an attribute of a transaction, exactly like its category, not a screen with its own data: `GET /api/transactions` would still answer `tagIds` and take the `tagIds` filter, both exports would still have to decide about their tag column and the report about `expenseByTag`, so a switch would buy a hidden management page at the price of a second shape for every one of those. A household that turned it off would also keep rows carrying tags it could no longer read or clear. Categories, the closest thing in the product, have no switch for the same reasons. See [Tags](tags.md).

The import inbox has no setting in the form either: its folder is a path on the server, so it is `App:ImportInbox` in the configuration rather than a setting, and the Import inbox section only shows it, with the files the inbox could not use. See [Bank statement import](bank-statement-import.md#import-inbox).

## The Ko-fi support link

`InstanceSettings.SupportLinkEnabled` (column default true) is part of `GET` and `PUT /api/settings` and is edited in the General section as "Show the Support on Ko-fi link". Off hides the button in every user's sidebar and replaces the personal show/hide checkbox under Appearance with a line saying an administrator turned it off. The button is a plain link to the developer's Ko-fi page; Ko-fi's widget script is not used, because the Content-Security-Policy allows same-origin scripts only and the browser makes no third-party request.

## One Settings page

Every user has one Settings entry at the bottom of the sidebar. It covers four routes that keep their own URLs, `/profile`, `/households`, `/users` and `/settings`, and each of them renders inside `SettingsLayout` (`components/settings-layout`, with `SettingsPending` in `components/settings-pending` as its loading state): a page titled "Settings", with the user's email address as its description and a grouped `SectionNav` beside the content. The groups are built per user, and a group with nothing in it is left out:

| Group | Sections | Shown to |
| --- | --- | --- |
| Personal | `profileSections` on `/profile?section=`: account, security, sessions, notifications, appearance, trash, and import (labelled Import and export) | everyone |
| Shared | Households (`/households`) | everyone |
| Installation | `settingsSections` on `/settings?section=`: general, features, currencies, regional, defaults, notification providers, market prices (while `Investments` is on), import inbox, backups; then Users (`/users`) | administrators |

`SectionNav` takes groups of items whose `link` is typed router link options, so one nav can point at several routes. From the `lg` breakpoint it is a sticky column with a label over each group; below that it is one scrolling row without labels. The account section holds only the display name and the password; notification choices moved to the Notifications section, described in [Email](email.md#notification-emails) and [Discord notifications](discord-notifications.md#screens). Import and export and Appearance are personal sections only: the installation sections used to repeat them, and a link to `/settings?section=import` or `appearance` now opens the General section. Users and Households put their title and a small outline create button ("Create user", "Create household") in a `SectionHeader` inside the layout, instead of a page header of their own.

The installation sections from General to Defaults are one form, `SettingsForm`, that stays mounted while the administrator moves between them, so edits in several sections are saved together from the sticky "Unsaved changes" bar. The form owns `PUT /api/settings`; a failure that names no field stays in that bar as a `FormError` instead of a toast. The `/settings` and `/profile` loaders take the section as a loader dependency and warm only what it shows: `/settings` always warms the settings and the account list the form needs, the backups only for Backups, the mail server only for Notification providers and the market price settings only for Market prices; `/profile` warms the profile. The skeletons count their rows from the same lists as the forms: the Features skeleton from `featureKeys` and the Notifications skeleton from `notificationKinds`.
