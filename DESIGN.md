---
name: Jx Finance
description: A private household ledger. Friendly, rounded, cartoon-soft, with exact figures.
colors:
  paper: "#fdf8f1"
  ink: "#2a2438"
  surface: "#ffffff"
  sidebar: "#f7efe4"
  indigo: "#4f43d1"
  indigo-edge: "#3127a3"
  muted: "#f5eee4"
  muted-ink: "#645b70"
  accent: "#ecebff"
  hairline: "#ebe2d5"
  edge: "#ddd0bd"
  edge-shadow: "#ddd0bd"
  rule: "#2a2438"
  input-stroke: "#857560"
  income: "#1b7546"
  expense: "#bf352d"
  positive-fill: "#23804f"
  destructive: "#b9332c"
typography:
  page-title:
    fontFamily: "Nunito Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: "2.25rem"
    letterSpacing: "-0.012em"
  figure-lead:
    fontFamily: "Nunito Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.015em"
    fontFeature: "lnum"
  section-title:
    fontFamily: "Nunito Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: "1.5rem"
  body:
    fontFamily: "Nunito Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: "1.375rem"
  label:
    fontFamily: "Nunito Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: "1.125rem"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "20px"
  full: "9999px"
spacing:
  row: "10px"
  group: "16px"
  section: "20px"
  gutter: "48px"
components:
  button-primary:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.surface}"
    rounded: "{rounded.full}"
    height: "36px"
  input:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "36px"
  tag:
    textColor: "{colors.muted-ink}"
    rounded: "{rounded.full}"
    height: "20px"
---

# Design System: Jx Finance

## Overview

**Creative North Star: "The Friendly Ledger"**

Jx Finance looks like a cheerful, hand-drawn account book: soft, rounded and a little cartoonish, but never vague about money. The page is warm cream paper. Each section is a white card on it with a 2px outline in the edge colour, 20px corners and a solid 4px drop edge underneath, like a sticker lifted off the page. Inside, hairlines separate rows in a list, and a double rule sits under a net total. Controls are chunky: pill buttons that sit on a darker edge and press down when clicked, thick rounded inputs, rounded meters and rounded chart bars. Motion is smooth and slightly springy.

The product is used in sit-down bookkeeping sessions on a desktop, so the playful shapes never cost density: rows stay compact and numbers are still the content. They are tabular, right-aligned, signed, and the easiest thing on the screen to read.

**Key Characteristics:**
- Outlined cards with a drop edge, not flat panels. Cards never nest.
- One rounded typeface, Nunito, everywhere: extra-bold for titles and headline figures, regular for rows.
- Color is semantic. Green is money in, red is money out or destructive, indigo is action and selection. Nothing is colored for decoration.
- Round, chunky components: pill buttons and tags, 12px inputs, 20px cards, 10px-tall rounded meters.
- Both themes are first-class; every token has a dark value.

## Brand

**The mark** is the ledger bird: a small bird in silhouette carrying a receipt in its beak. It is built from constructed curves and straight lines, not traced, so its edges stay exact at every size. The receipt is an abstract slip with a torn lower edge and two cut lines, tilted 35° and gripped at the middle of its top edge; a thin gap separates it from the beak, so the beak reads in front of it. The eye, the wing, the receipt lines and that gap are cutouts, so whatever is behind the bird shows through. It stands directly on the page with no tile, box or outline around it, the same way content does.

**The small mark** is the same bird drawn for 16 to 24px: no legs, a larger eye and wing, and a receipt about a fifth larger, so the receipt still reads where the full mark's details would close up. `BrandMark small` renders it; it is used below 24px only, such as the favicon and the landing footer.

**The lockup** is the bird followed by "Jx Finance" in the display face at its display weight (Nunito 800 by default). Use `Brand` (`components/brand`) everywhere: `compact` renders the bird alone (collapsed sidebar), sizes `sm` (mobile header), `md` (sidebar, the default) and `lg`, and `stacked` puts a larger bird above the name, centered; `lg` is only used stacked, on the sign-in, setup and password pages and as the landing pages' sign-off. An installation name from settings replaces "Jx Finance" beside the bird; a long one truncates to one line beside the bird and wraps to two lines in the stacked lockup, with the full name in `title`. `BrandMark` is filled with `primary`, so it follows the theme and the chosen palette: indigo in light, pale indigo in dark. It is sized by height (`h-*`); the width follows the 381:265 shape (392:229 for the small mark).

**Files** in `frontend/public`: `favicon.svg` (the small mark, switches between indigo and pale indigo with the browser color scheme), `favicon.ico` (16, 32, 48, the small mark), `brand/apple-touch-icon.png` (180, square, the OS rounds it), `brand/icon-192.png`, `brand/icon-512.png`, `brand/icon-maskable-512.png` (bird at 56% inside the safe zone), `brand/mark.svg`, `brand/mark-maskable.svg`, `brand/social-preview.png` (the 1200×630 share card: the lockup and "A private household ledger you run yourself" on the hero indigo over a torn edge and a paper strip with the repository address, uploaded as the GitHub repository's social preview), and `site.webmanifest`. Icons that need a solid background (ICO, PNG, maskable) put a paper bird on a Ledger Indigo tile; that tile is the only filled tile in the brand and never appears inside the product. Browser chrome takes the sidebar color through `theme-color`: `index.html` starts with the Ledger values by OS color scheme, and the theme store rewrites them from the live `--sidebar` whenever the theme or palette changes.

**In print.** Every printed page of the app starts with the small lockup over an ink rule (a print-only block in the root layout) and ends with "Jx Finance · 1 / 3" in muted 8pt, an `@page` bottom-centre margin box in `global.css` with a 15mm page margin; navigation, the hub tabs and buttons are hidden with `print:hidden`. The transaction PDF follows the same pattern from the server.

**Rules.** Keep clear space of one quarter of the bird height on every side. Minimum height 16px; below 24px use the small mark. One color only, `primary` on a neutral surface or paper on indigo: never income green, expense red, gradients, shadows or outlines. The bird always faces right, toward the name. Do not redraw, rotate or crop it, do not take the receipt away, and do not place it inside another box.

## Colors

Warm cream neutrals with a vivid indigo accent and a deep plum ink. Tokens live in `frontend/src/global.css`; dark values are defined under `.dark`. Ledger Indigo is the default palette; Plum (blush paper, berry accent), Sepia (parchment, burnt-orange accent) and Graphite (cool grey paper, charcoal accent) are per-browser alternatives under `[data-palette]` that re-tint the neutrals, the edges and the primary, each distinct enough to tell apart at a glance. Income green, expense red and the destructive fill are identical in every palette.

The names below are the frontmatter names; the CSS variable each one maps to is given in brackets.

### Primary
- **Ledger Indigo** (`indigo`, `--primary`; charts `--chart-1`): primary buttons, links, checked checkboxes, selection, the active sidebar link, the tab underline, meters that measure neutral progress, the user monogram. The focus ring (`--ring`) is a deeper indigo so it keeps 3:1 at 60%.
- **Indigo edge** (`indigo-edge`, `--primary-edge`): the solid 3px edge under a primary button and the active sidebar link (`shadow-press`); `--destructive-edge` does the same for a destructive button (`shadow-press-destructive`).

### Secondary
- **Income Green** (`income`, `--income`, for text; `positive-fill`, `--secondary` / `--chart-2`, for bars and meters): signed income amounts, reached goals, positive change.
- **Expense Red** (`expense`, `--expense`, for text; `destructive`, `--destructive` / `--chart-3`, for fills and destructive buttons): expense totals, over-budget states, debts, destructive actions.

### Neutral
- **Paper** (`paper`, `--background`): the page.
- **Surface** (`surface`, `--card` / `--popover`): overlays, popovers, dialogs, auth forms, and the section card fill in both themes.
- **Sidebar** (`sidebar`, `--sidebar`): the second neutral layer for navigation chrome and the mobile header.
- **Muted** (`muted`, `--muted`): input fills (40%), row hover, the sidebar link hover in light.
- **Accent** (`accent`, `--accent`): the accent tag, the focused select item, menu item and notification entry, sidebar-link hover, the pressed fill of an outline toggle and of the checked segment of a segmented control, file-drop hover.
- **Ink** (`ink`, `--foreground`): text. The ink rule (`rule`, `--rule`) is the same color in light and marks the tab baseline, fieldset rules, an ink `RuledLine`, the net rule in chart tooltips, the chart zero line and the double rule under a net total.
- **Muted Ink** (`muted-ink`, `--muted-foreground`): metadata, labels, table headers, inactive navigation and tabs. 4.5:1 or better on paper, sidebar, surface and muted in every palette.
- **Edge** (`edge`, `--edge`): the 2px outline and the solid drop edge of cards, outline buttons, dialogs, popovers and menus (`shadow-pop-sm`, `shadow-pop`, `shadow-pop-lg`). In dark it is a lighter plum than the card, so the outline reads as a raised rim. Each palette sets its own edge, so Plum, Sepia and Graphite cards are outlined in their own tint.
- **Edge shadow** (`edge-shadow`, `--edge-shadow`): the colour of those drop edges. In light it matches the edge; in dark it is near-black, so a card sits on a dark drop rather than a second lighter band.
- **Hairline** (`hairline`, `--border`): row and table dividers, the table header rule, the rules of a status line, tag and card outlines, the meter track, dialog footers, chart grid lines.
- **Input stroke** (`input-stroke`, `--input`): the borders of inputs, selects and checkboxes, and budget limit bars.

### Named Rules
**The Semantic Color Rule.** A color means the same thing everywhere. Category lists, charts and meters never use a rainbow to tell rows apart; position, label and amount do that.
A to-do is not a warning. An open line of the month-close checklist, on the Month page and in the dashboard prompt, carries a muted-ink dashed circle, a done one a green check, and a month still open a muted dashed circle beside its title (`statusMarkers` in `features/month-close/status-markers.ts`). Expense red with an alert icon is kept for something that is really wrong: a month that changed after closing, a payment that is overdue, a balance below zero.

**The Signed Money Rule.** Direction is never color alone. Signed amounts carry "+" or "−" as well as the income color; plain expenses stay ink. A net or a change (net, gain, net-worth change, pace) is green with "+" when positive, red with "−" when negative, and neutral ink without a sign at zero: `SignedAmount` renders it, `sign: "auto"` on a `SummaryStats` item colors it the same way, and `DualCurrencyAmount` takes `signed` for an amount with a second currency. A single transaction keeps its own rule (`TransactionAmount`): income "+" in green, an expense "−" in ink, like the expense total of the ledger totals line and the charges of an investment account. A refund is money back but not income: it reads "+" in ink with a neutral "Refund" tag, and a negative category in a breakdown keeps its "−" amount with an empty bar.

## Typography

**Display Font:** Nunito Variable at weight 800 (Segoe UI, system-ui fallback), self-hosted.
**Body Font:** Nunito Variable (Segoe UI, system-ui fallback), self-hosted.

**Character:** One rounded sans with soft terminals, which gives the friendly, cartoon voice; its figures are tabular by default, so amounts still line up. It covers Lithuanian diacritics. Titles and headline figures use the `font-display` weight, 800 for Nunito and 600 for every other typeface choice. This is the default; a reader may switch their own browser to Source Sans only, Source Serif only, system fonts, Inter, Atkinson Hyperlegible, IBM Plex or Newsreader with Inter, and to a smaller or larger text size. Always use `font-sans` and `font-serif` (the display role), never a family name, so those choices apply.

### Hierarchy
- **Page title** (display 800, 1.75rem/2.25rem): one per page, rendered by `PageHeader`. Tailwind `text-page-title`, which carries the size, line height and tightened tracking. The dashboard is the exception: its `h1` is the shown month in the lead-figure size `text-stat-lg`, with the month navigation fixed at the end of the row.
- **Lead figure** (display 800, 2.5rem, lining tabular): the single most important number on a summary (`SummaryStats`). Tailwind `text-stat`, stepping down to `text-page-title` below `sm` so an amount fits a phone on one line, or `text-stat-lg` (2.75rem) where a card shows one figure alone (`DashboardStats`); both carry the 1.1 line height and tightened tracking. The other figures of a summary are sans 600 `text-xl`.
- **Section title** (sans 800, 1.125rem/1.5rem): `SectionTitle`, an `h2` with `text-lg leading-6 font-extrabold` at the top of a section card.
- **Dialog title** (sans 800, 1.125rem): `DialogTitle` and `AlertDialogTitle`, Tailwind `text-lg font-extrabold`. The sign-in, setup and password card titles use the same weight one step larger (`text-xl`).
- **Body** (sans 400, 0.9375rem): rows, forms, table cells. Tailwind `text-sm`.
- **Label / metadata** (sans 400–500, 0.8125rem): table headers, tags, secondary lines. Tailwind `text-xs`.
- **Counter** (sans 600, 0.625rem): the unread count on a bell badge and nothing else. Tailwind `text-2xs`.

### Named Rules
**The Display Budget Rule.** The display role (`font-serif font-display`) appears in page titles, the wordmark and lead figures only. Buttons, labels, table cells and section titles are always `font-sans`.

**The Tabular Rule.** Every amount, date column and count uses `tabular-nums`, and amounts are right-aligned in a column of fixed or shared width.

## Layout

A fixed navigation sidebar (232px, `w-58`, collapsible to 64px) on the left. The page column takes the full remaining width, with no maximum. Its side padding is 16px, then 32px from `sm` and 40px from `2xl`. Vertical padding is 24px and 32px from `sm`. There is no top bar on desktop: the collapse control is a small round handle on the sidebar's right border, level with the brand, and the notification bell sits in the sidebar foot above the user tile, which opens the account menu (profile, language, theme, keyboard shortcuts, sign out). Below 768px the sidebar is replaced by a compact 56px header and a horizontally scrolling navigation strip, both on `sidebar`; in the header the household switcher is an icon button, with the household's name in its tooltip and accessible name. Before it sit two ghost icon buttons for the phone's main jobs: New transaction (`+`, the ledger's add dialog) and the command palette (a magnifier), since a phone has no `Mod+K`.

Vertical rhythm: 20px between page sections (`space-y-5`), 8px below a section's title row before its content (`SectionHeader`, `mb-2`), 16px between form fields (`FormGrid`, `gap-4`), 10px row padding (4px in the compact ledger). Two-column page bodies use `SplitColumns`, a 5fr/7fr split with a 48px gutter (`gap-x-12`) from `lg`, so the narrower column holds lists and the wider one holds charts or tables. Balance the two: on Reports the category and tag lists sit in the narrow column and the trend, the payee list with its long bank texts, the place map and the receipt table in the wide one, so neither column runs on past the other. The Settings pages (`SettingsLayout`) put a 13rem section nav beside the content.

The sidebar holds eight entries at most, grouped by job with 16px of extra space between groups, not labels: keep the books (Dashboard, Transactions, Accounts, Categories), Plan, then Wealth and Reports, with Settings pinned to the bottom of the list. Categories, Plan, Wealth and Reports are hubs: one entry for several related pages (Categories, Tags and Rules; Budgets, Goals and Recurring entries; Net worth and Investments; the reports Overview and Month), which appear as tabs under the hub's title. Settings is one entry for the profile, households, users and installation pages. Features switched off for the installation drop out of the list and out of the tabs; a hub left with a single page shows that page's own name and icon.

## Elevation & Depth

Cartoon depth: things that sit on the page are lifted by a solid, unblurred drop edge in the edge colour rather than a soft shadow. Section cards and `Card` take `shadow-pop` (4px), outline buttons `shadow-pop-sm` (2px), primary and destructive buttons a 3px edge in a darker shade of their own fill (`shadow-press`, `shadow-press-destructive`). A button rises 1px on hover with a springy ease (`ease-spring`) and, when pressed, sinks onto its edge and loses it: 2px for outline buttons, the full 3px for primary and destructive ones. The current navigation link is a lifted card chip, not a button, so it takes `shadow-pop-sm` and never presses. Floating layers (popovers, select menus, menus and dialogs) carry a 2px `edge` ring and `shadow-pop-lg`, a 6px drop edge plus one soft blur; toasts are cards too, with 20px corners, a 2px `edge` outline, `shadow-pop-lg`, a semibold message and pill action buttons; chart tooltips take a 2px `edge` outline and `shadow-pop`.

Under reduced motion, movement stops (animations end at once and transforms jump) while colour, fill, border, opacity and shadow changes still fade. Motion is smooth and uses four named durations: `duration-quick` (140ms) for overlays opening and closing, `duration-base` (240ms) for hover, state changes and the sidebar width, `duration-view` (280ms) for a page or section entering, and `duration-slow` (450ms) for the tab underline and meter fill. Transitions without their own easing use a soft ease-out (`--default-transition-timing-function`). Content waiting for fresh data dims to 75% (`stale`), which keeps muted text above 3:1. The signed-out landing pages have the only entrances of their own, outside the four durations (see Landing page below); all are `motion-safe`.

## Shapes

Section cards, `Card`, dialogs, popovers, menus and select menus use 20px corners (`rounded-xl`); inputs, selects, skeletons, tooltips and sidebar links use 12px (`rounded-lg`, `rounded-xl` for sidebar links); select and menu items use 8px (`rounded-md`); checkboxes use 5px; `kbd` uses 6px (`rounded-sm`). Buttons, tags, segmented controls, meters, the tab underline and the meter mark are pills (`rounded-full`), and icon-only buttons are circles. Chart bars have a 6px top radius and chart lines round caps. Outlines are 2px on cards, overlays, buttons, inputs, selects, checkboxes and segmented controls, and 1px on tags and hairline rules; the other heavier strokes are the 4px active-tab underline, the 3px double rule under a net total and the 3px focus ring of `ring` at 60%, the lowest opacity that keeps 3:1 against every surface. That ring is the `focus-ring` utility (`focus-ring-inset` for tabs, segmented-control items, menu items, the search field of a searchable select and notification entries); use it rather than writing the ring classes out.

## Components

### Sections
`Section` (`src/components/ui/section`) is an outlined card: `card` fill, a 2px `edge` outline, 20px corners, the 4px `shadow-pop` drop edge and 16px padding on phones, 24px from `sm`. `Section` rendered `as` another element (`as="div"`) is the same surface for blocks without a section title (summary stats, a standalone table or list). Cards never nest: a card inside a card or a dialog drops its fill, outline, drop edge and padding. Because a nested `Section` loses its border and padding with a stronger selector, a card that splits titled sections by hairlines (`divide-y` with padding on its children) wraps each one in a plain `div`. Pages stack panels 20px apart and use the full width beside the sidebar. `SectionTitle` (an `h2`, sans 800, 1.125rem) opens a section. Lists inside use `Rows` (hairline dividers between rows, none above the first or below the last). A name that opens the ledger filtered to it (`TransactionsLink`, in breakdowns, budgets and the dashboard lists) stays ink with a dotted muted underline that turns solid on hover, so it reads as a way into the rows without colouring the list. On the dashboard, `DashboardSection` adds the title row with an optional "go to page" link. Do not wrap page content in `Card`.

### Summary stats
`SummaryStats` is one `Section` laid out as `SplitColumns`: one lead figure in the display face, with no rule under it, and the remaining figures as a plain definition list with no rules, in sans 600 `text-xl`. Mark the lead with `lead: true`; without one, the first item leads. Any figure can carry a `note` under it, and a figure that is not an amount (a savings rate) passes preformatted `text` instead. Amounts never wrap; preformatted text may. Four remaining figures sit two by two when the summary has at least 17rem of content width, and the lead then aligns with the top row; with one row the lead and the figures share a bottom edge. Narrower summaries show one per row. `ReportStats` lays out income, expense and net this way and appends any `extra` figures after them. A summary never adds up figures that measure different things: the budgets summary leads with the overspend of the budgets that are over and gives what is left per period, never one total across weeks and years. A closed month on the Month page sets its figures (net leading, income, expenses, income kept, net worth, with the month's budgets beside them, then the note) on the double rule, `border-b-3 border-double border-rule`, like a ruled-off page of an account book; the panel's fill stays the only surface. Beside the budgets the month's summary drops its own two columns and stacks the lead above the other figures (`className="lg:grid-cols-1"`), so a 2.5rem net never shares a narrow column with them.

### Tables
No surrounding box and no header fill. Header cells are 36px tall, `text-xs` medium muted, with a hairline bottom rule; body rows are hairline-separated, with a `muted` 50% fill on hover. Cells use `px-3`. A table passes `label` to `Table`, which then wraps it in a `ScrollRegion` of that name, a keyboard tab stop while its content overflows, and pulls it out by `-mx-3`, so text aligns with the page edge while hover fills have breathing room and a narrow screen scrolls the table rather than the page; `TableSkeleton` is pulled out the same way. Dates and amounts never wrap.
Wide tables pass `columns`, one width class per column and `undefined` for the description, which takes the remaining space; `Table` renders the `colgroup` and switches to `table-fixed`. The ledger and the import review keep their amount column at `w-30` and widen it to `w-38` while the page holds an amount longer than 13 characters (a million euros, tens of millions of forints or yen, billions of rupiah), raising the table's minimum width by the same amount; the ledger's minimum width leaves the description at least 240px before the table scrolls. The ledger keeps to seven columns: tick box, date, description, category (a quarter of the table), account (an eighth, from `xl` only), amount and the row actions (`w-23`, two ghost icon buttons: a group row shows Rename and Ungroup, while a transaction row shows Edit on hover or focus alongside its menu). Below `xl` the account name opens the description's muted second line, and a row's tags sit on that line as chips rather than in a column of their own. Every column is wide enough for its header with the sort and filter buttons, so a header never runs into the next one. A group row's date range breaks between its two dates, never inside one. A refund's tag sits before its amount and moves onto its own line above it when the column is too narrow for both. Category and account take a share of the table rather than a fixed width, so on a wide screen they grow with the description instead of leaving it all the spare room. Their names wrap to two lines like the description and then truncate with the full text in `title`, so row actions are never pushed out of view; the inline category picker (`ComboboxField` in its `ghost` variant) grows to two lines for the same reason.
The ghost picker shows its chevron only while its row is hovered, it has focus or its list is open, and always on a touch screen, so a page of rows does not read as a column of dropdowns. In the 90-day forecast table a bill's name wraps and its Overdue tag moves under it on a narrow screen.

### Ruled lines
A status line or a short summary that is not a list sits between two rules instead of in a box: `RuledLine` (`components/ui/ruled-line`), `text-sm` with 10px above and below, rendered `as="p"` or `as="dl"` where the content is one sentence or a list of terms. The default `hairline` tone holds the status lines of Settings (newest exchange rate, market price fetch, import inbox folder); `ink` holds a figure that belongs to a form or its result (a conversion's rate, an investment entry's cash effect, a broker connection's last sync, a broker import's result).

### Tags
`Tag` (`components/ui/tag`) replaces every ad hoc pill: a bold `text-xs` pill with a 1px outline. Tones: `neutral` (outline), `accent` (tinted fill), `positive`, `negative`. A tag never grows past its container: it truncates with the full text in `title`, and a `HintTag` is focusable so keyboard users reach its tooltip. Use sparingly; plain text is preferred when the column header already names the attribute.

### Meters
`Meter` (`components/ui/meter`) is a 10px (`h-2.5`) pill on a hairline-colored track; the rounded fill slides in from the left over 450ms (`duration-slow`), moved with a transform inside the clipped track so it never animates layout, and a limit mark is a 4px rounded ink tick. `primary` for budgets, `positive` for goals and reached targets, `negative` for over-budget. Pass `label` to expose it as `role="meter"`.

### Buttons and inputs
Controls are 36px by default (`h-9`). `sm` and `icon-sm` are 32px, `lg` is 40px, `icon-handle` is a 24px circle used only for the sidebar collapse handle; every button is a pill with bold text and a 2px outline, and every size grows to 44px on touch devices. `sm` is the size for toolbar and inline actions: Export, Filters, the retry button in `ErrorState`.
Every button with a text label is either primary (filled), destructive (filled red) or outline; a text action that removes something is `outline-destructive`, an outline button with expense-red text. Only icon-only buttons are ghost. One primary button per view, and form actions sit in a right-aligned footer after the last field, Cancel before the primary: `FormActions` draws it, with any extra action (Save and add another, Preview) between Cancel and the primary, and in a dialog it sticks to the bottom of the scrolling body. A dialog without a form uses the same footer with its buttons as children; an alert dialog uses `AlertDialogFooter`. Row actions are ghost icon buttons, and a lone remove icon among them is `ghost-destructive`: muted until hovered or focused, then expense red, so a row of trash cans does not shout; a row with three or more of them shows a single vertical-ellipsis button instead, which opens a menu listing every action with its icon and name, the remove action last in expense red. Every icon-only button shows a tooltip: an `icon` or `icon-sm` `Button` uses its `aria-label` as the tooltip when no `tooltip` is given, so it only needs the label (calendar day cells pass `tooltip={false}`); a text button gets a tooltip only through `tooltip`. A toggle (My share, open balances) stays outline and, when pressed, takes an indigo border and the `accent` fill instead of turning primary; the checked segment of a `SegmentedControl` looks the same, on a thumb that slides between segments. Inputs, selects and checkboxes have a 2px `input-stroke` border, which turns `expense` red while the field is invalid, in both themes. In light, inputs are filled with `muted` at 40% and turn to paper on focus; in dark they are filled with `input` at 30%. A password field (`PasswordInput`) is the same input with a ghost `icon-sm` eye button inside its right end, which shows the typed text while pressed.

### Charts
Charts are built from `components/chart` and use only `--chart-1` (indigo), `--chart-2` (green), `--chart-3` (red), ink and muted ink. All of them share these rules:
- Horizontal grid only, as soft dashed hairlines (4 6); no axis lines or tick marks.
- The first solid series of a line chart (net worth, the debt balance, investment value, this month's pace, the forecast) sits on a soft fill of its own colour, fading from 22% to nothing at the baseline. Dashed, dotted and comparison lines and projections are never filled, so the fill marks what actually happened. Lines have round caps and joins.
- Compact ticks at 12px in muted, tabular figures, in the reporting currency. A date axis longer than a few weeks names months with the full year ("Nov 2025"), never two digits that read as a day ("Nov 25"). The value axis is as wide as its longest tick (Recharts `width="auto"`), so "−1,1 mlrd. €" is never cut off.
- The legend is plain HTML above the plot: 10px squares with 3px corners for bars, 10px circles for point markers, a 14px rounded 4px-thick dash for lines, a dashed dash for comparison series, and a dotted dash for a reference average. A chart with several lines tells them apart by pattern as well as colour.

Income and expense over time is one component, `IncomeExpenseChart`, used by the dashboard and reports:
- Paired bars, income green and expense red, at most 18px wide, 2px apart, with a 6px top radius.
- The net is a 2px straight ink line with round caps and joins; it is never smoothed, so it never suggests values between months. It is drawn only from six points on: with fewer, a line through two or three buckets reads as a trend that is not there, and the legend drops it. It has open dots (8px, card fill, 2.5px ink ring) when there are 16 points or fewer, and a filled dot on hover.
- An ink (`rule`) zero line.
- When reports compare against an earlier period, two 1.5px dashed lines (4 3) in green and red show "Earlier income" and "Earlier expense". The dashboard never shows them.

Line and bar charts share one hover style: a 1px dashed (3 3) muted-ink line at the bucket, a 10px dot with a 3px card-coloured ring on each solid line, and `ChartTooltip`.
- The tooltip is a popover surface with a 2px `edge` outline, 12px corners and `shadow-pop`.
- The period is a muted label. Below it is one row per series that has a value, with its swatch and tabular amounts.
- Amounts are signed only where the series is signed (income and expense), and the net sits under an ink rule.

The individual charts:
- **Spending pace (dashboard):** stepped cumulative lines by day of month. This month is a 2px indigo line that stops today; a dashed indigo "Projected" line continues it to the month end; the average of the three months before is a dotted muted-ink line.
- **Dashboard budgets, goals and account balances:** `Meter` lists, not charts.
- **Dashboard summary:** the share of the month's income kept as one square-ended arc on a hairline track, green, or red filled when more was spent than came in; it is the only ring and does not animate.
- **Shares of a whole** (balance by account on the dashboard, investment allocation): `ShareBars` (`components/share-bars`). Each row shows the name, its percent of the positive total (blank for zero or negative rows) and the amount, over a indigo `Meter`, red for a negative amount. Meter length is scaled to the largest absolute amount. The amount slot (`ShareRow`) is at least `w-24` (`w-28` in `ShareBars`) and grows for a longer figure while the name truncates; when the name, a note and the amount cannot share one line, the amount moves to its own line, right-aligned.
- **Accounts table:** no separate share list. From `lg` a "Share of total" column holds a indigo `Meter` and the percent of the positive total of every account's reporting balance, blank for zero or negative balances. With more than one account listed, a "Total" footer row sums the listed accounts in the reporting currency on a double rule (`border-b-3 border-double border-rule`), red when negative.
- **Budgets page:** the summary above leads with "1 of 5 budgets over" in the expense colour when any budget is over, then "Left this month" and the other periods. One `ProgressRow` per budget, its `Meter` indigo and red once over the limit. From `sm` the figures sit in a column of at most 18rem beside the title; an amount and its target ("of €2,000.00") wrap between each other, never inside a figure.
- **Cash-flow forecast (accounts and recurring entries):** one account's balance by day as a 2px indigo step line (`stepAfter`), with an ink zero line; when the account has usual spending, a dashed 1.5px indigo "With usual spending" line and a legend. Warnings sit above the chart as expense-red sentences, and the entries follow in a table.
- **Net worth composition:** three lines, accounts solid indigo, assets dashed green, debts dotted red.
- **Net worth history:** a single indigo line on an automatic domain so the change is visible. Both net worth charts show one muted sentence until there are two snapshots. On the net worth page a dashed 1.5px indigo "At this pace" line continues it from the last snapshot, with a legend, and the pace and milestones follow below a hairline rule as muted text with the amounts in tabular figures.
- **Investment value:** market value solid indigo, cost basis dashed muted ink.
- **Debt balance:** solid indigo, with extra payments as a dashed green line and, while payments are tracked, the tracked balance as a dotted red line.
- **Asset value:** a indigo step line, with each recorded valuation as a indigo point marker.
- **Debt payment split:** stacked yearly bars, principal indigo, interest red, extra green, each segment outlined by a 2px card-coloured gap and the top one rounded.
- **Money flow (reports):** a Sankey from income categories through one "Money in" node to expense categories and Kept, hidden below `lg`. Nodes are 12px indigo bars with 4px rounded corners, 28px apart; Other, Money back, From savings and Kept are muted ink. Links carry no rainbow: into the hub green, out of the hub red, and those of Money back, From savings and Kept muted ink, all at 30% opacity. Left-column labels sit left of their bar and right-column labels right of it, the name in ink (cut to 24 characters with an ellipsis) over the amount in muted tabular figures; the hub's label is centred above it. Hovering a node shows the popover tooltip with its name and amount, and for Money back one row per category; category nodes show a pointer and open the ledger.

- **Spending by place (reports):** a map of Lithuania behind a List and Map switch, offered only when the installation has its tile file. Land is paper, water `accent`, main roads hairline, the country border a dashed `input` line and city names muted ink in Source Sans 3. One indigo dot per place at 45% with a 1px indigo stroke, its area proportional to the amount, the largest drawn first; a dot shows a pointer and opens the ledger. The list stays the default view.

Charts do not animate, do not take keyboard focus and never show a focus outline; each is wrapped as a labelled image (`role="img"`). The place map is the exception: its canvas takes focus for panning and zooming. Series labels come from translations, never from data keys.

### Ledger tools
The ledger pairs a search field with its totals. A list that can be filtered shows a totals line above it: the count, then signed income (`+`, green) and expense (`−`, ink), both semibold, in tabular figures with muted labels.

On desktop, when rows are selected, a selection toolbar with the selected count and signed net takes the place of that line. Both sit stacked in one grid cell with the one not in use invisible, so ticking a row never moves the table; at a content width of 1024px or more each fits one line. The toolbar holds:
- "N selected".
- A category select with an outline "Set category" button. While the selection mixes transaction types, a muted hint of at most two lines takes their place.
- An outline "More" button opening a menu, built like the row-actions menu: Set tags, Move to account and Group (disabled below two rows). Set tags and Move to account open a small dialog with the tag picker, or an account select and a one-line hint, then Cancel and the primary action.
- An `outline-destructive` "Delete" button, which asks for confirmation and then offers Undo in its toast.
- An outline "Clear selection".
- The toolbar itself never holds a primary button.

Shift-click on a row's tick box, or Shift+Space on it, ticks or clears every row between it and the box used last.

The mobile list has no selection.

The statement balance, projection and difference stay above the scrolling review when available. The selection summary shows the following items.
- "X of Y selected", duplicates and transfers.
- The net of the selection per currency, each green or red by sign and set on a double rule (`border-b-3 border-double border-rule`).
- A Category and group button reveals the bulk controls when rows are selected.

A review row's description cell holds the payee in medium ink, the bank's purpose text under it as a muted `text-xs` line truncated with the full text in `title`, and then one wrapping line of tags for what the product found or filled in; there is no separate status column. The tags are:
- A neutral "Suggested category" tag, with a tooltip, until the user changes the category.
- An accent "Filled by a rule" or "Learned" tag, with a tooltip naming the rule or the confidence.
- An accent "Matches your entry" tag, with a tooltip naming that entry.
- An accent "Looks like a transfer" tag.
- An accent "Refund" tag on an incoming row recorded as a refund.
- A neutral "Reversal" tag, and a neutral "Unusual amount" tag with the sentence as its tooltip.
- A neutral "Already imported" tag.
- After them, the row's own tag chips and a neutral "Spread · 12 months" tag.

The review table has six columns (checkbox `w-10`, date `w-27`, description, amount, category `w-48`, a `w-12` options column) and a minimum width of `min-w-200`, so it fits a 1024px laptop window without scrolling sideways. The category cell stacks "Record as" above the category when the row needs it. Tags, the spread and "Mark as transfer" sit behind one ghost icon button per row ("More options", `ImportRowOptions`) that opens a popover, so a row costs three or four tab stops. A row already imported is muted (`text-muted-foreground` on the row and its amount), its checkbox and category are disabled and it has no options button.

A confirmed import replaces the review with a result panel (`ImportResultPanel`): the title "Statement imported", one status line of counts that leaves out every zero, and, when a closing balance was recorded, a hairline-topped line with the match sentence and the closing balance on a double rule (`border-b-3 border-double border-rule`). Below them sit the next actions: a primary "Categorize N rows" link while imported rows lack a category, "View imported rows" (outline, or primary when nothing is left to categorize), an outline "Month close: September 2026" link for an ended month while month close is on, and a `link-muted` "Import another file". There is no celebration beyond the double rule.

Below the `md` breakpoint a wide table becomes a ledger list:
- The first line holds the description and the signed amount, plus an attachment count. A `≈` line can sit under a foreign amount.
- Tag names follow the first line in muted small text, separated by middle dots.
- The second line holds the date, category and account in muted small text. The category is left out when it already stands in for a missing description.
- Row actions sit at the end.
- The amount is always visible without scrolling.
- Filters and sort move into one dialog, opened by an outline "Filters" button with the active count and titled "Filter and sort".
- The ledger header keeps Add transaction and Import bank statement visible on desktop. More holds secondary actions and display options. Below `sm`, Add transaction comes first and Import bank statement moves into More.

Keyboard keys are shown as `kbd`: 20px tall, 2px radius, hairline border, `muted` 40% fill, monospace at the label size.

### Money in several currencies
Every amount is formatted in its own currency with `useMoney().format(value, currency)`; omitting the currency means the reporting currency. A foreign amount in a table carries its reporting-currency value on a second line, `text-xs`, muted, prefixed with `≈`. An account that holds more than one currency lists each balance under its total as a `text-xs` muted line, without `≈` because these are real balances, not conversions. A movement between currencies (a conversion or a cross-currency transfer) reads `sold → bought` on one line with tabular figures. An amount input that needs a currency pairs the input (`flex-1`) with a compact `CurrencySelect`, which wraps itself in `w-24` and shows only the code. It renders nothing when the household has only one usable currency. Standalone currency fields use the full `CODE · Name` label. Rates show four decimals as `1 EUR = 1.0842 USD`. In forms the rate sits between two ink rules (an ink `RuledLine`), never in a card; in the conversions list it sits inline in the muted metadata line.

### Overlays and errors
The date picker calendar (`components/ui/calendar`) uses 32px pill-shaped day cells in semibold figures; today is extra-bold indigo text, the chosen day or range ends are filled indigo, and the days between sit on an `accent` band with rounded ends.
Dialog scrims are flat (`bg-black/30`, no blur). Dialogs are a popover surface with 20px corners, a 2px `edge` ring and `shadow-pop-lg`; alert-dialog footers are separated by a hairline, with no fill. A delete confirmation names the item.

`ErrorState` handles inline load errors. It shows:
- An expense-red alert icon on a 36px rounded tile tinted with the destructive colour.
- The named failure in bold ink.
- One muted line saying the ledger is unchanged.
- A small outline "Try again" button, when a retry is possible.

An empty list or table (`EmptyText` at its default size) leads with the bird, small and tinted, in a round accent tile, and says what the list is for when a first entry needs explaining. The small size, used inside rows and menus, stays text only.

Icon-sized slots pass an icon fallback to `QueryBoundary` instead (the notification bell), and chrome slots that can fail quietly render nothing.

`RouteError` handles a failed page. It offers "Try again" (primary, which also reloads the route's data) and "Reload the page" (outline). It keeps the page title when the route is one of the main navigation pages; other routes get the untitled message. When the whole app fails it shows "Jx Finance could not be loaded." in a left-aligned column, centered on the page under the bird in a large round accent tile. An address that matches no route gets `NotFound` in the same layout: the bird tile, a small indigo "404", "This page doesn't exist." and a primary "Go to the dashboard" link. Below the buttons a closed "Technical details" disclosure (`ErrorDetails`) holds the caught error in monospace: the HTTP status and error code for an API failure, then the error name, message and stack, selectable in one click for a bug report.

A section keeps its title while its content loads or fails: the `QueryBoundary` sits inside the `section`, below the `h2`. Pass `errorSubject` (normally the section title) so the message names what failed ("Recent transactions could not be loaded.").

The first paint is the splash: the bird centered inside a 2px hairline-colored ring, with an indigo arc spinning around it; the arc stops under reduced motion. It is inline markup in `index.html`, styled by Tailwind classes, and repeated by `Splash` as the root pending component, so no partial layout flashes before the session check finishes. It also covers crossing the sign-in boundary in either direction: while the requested page and the page still on screen sit on different sides of sign-in (signing in, signing out, a session that expired), and until the signed-in user has loaded, the root layout shows `Splash` rather than one side's page inside the other side's layout. Every signed-in route has its own `pendingComponent` that mirrors its page: the same header, sections, grids, gaps and row shapes. `RoutePending` shows it both while the route loads and while the page's queries suspend.

Loading placeholders take the exact shape of what replaces them, so nothing moves when data arrives. A text line is a `TextSkeleton` with the `size` of the real text: a short bar centred in a box one line-height tall, so rows and headings keep their height. Each row or block with a skeleton exports it next to itself, reusing its own classes: `RecordRowsSkeleton`, `NamedRowsSkeleton`, `ProgressRowsSkeleton`, `ActionRowsSkeleton`, `ListSectionSkeleton`, `SummaryStatsSkeleton`, `TableSkeleton`, `FormGridSkeleton` and `ChartSkeleton` (the plot height plus the legend line when the chart has one). `RowsSkeleton` mirrors `TimelineRow` and `SectionSkeleton` a titled section. Skeletons are `border`-coloured, pulse, and are hidden from assistive technology; the page shell announces loading once. A pending button keeps its width: the spinner sits over the label instead of beside it. The root reserves the scrollbar gutter, so a page growing past the viewport does not shift sideways. A zero amount is neutral ink with no sign, and a chart with nothing to plot is replaced by one muted sentence.

A failed form submission stays on screen. `FormError` (`components/form-error`) renders a `role="alert"` block in `text-expense` under a 1px expense rule, above the form footer: a medium title line, then each server reason when there are several or when some were already shown on their fields. It renders nothing when every error landed on a field. The mutation is marked `meta: { silent: true }` so it does not also toast. Error toasts stay for 12 seconds; a failed query only toasts when data is already on screen.

Every row the user entered can be corrected: a ghost pencil before the delete button opens the same form that created the row, titled with the row's name and saved with "Save". A row the product will not let them change (a broker import) shows no pencil and carries a tag whose tooltip and screen-reader text say where to correct it.

Below `md`, accounts and users follow the same ledger list as transactions. The import review has its own mobile list: the payee, the purpose text and the date under it, the amount on the right, then the row's tags, then "Record as" and the category with the "More options" button beside them.

In the import review:
- Once a preview exists, the upload form collapses to one line (file, account, "Change") at every width.
- "Record as" appears on rows that look like transfers, match the user's entry, may be refunds, or once a transfer is set; otherwise "Mark as transfer" is a small outline button in the row's "More options" popover.
- The sticky footer keeps net amounts by currency beside the Import button, which shows the selected count.
- The review pages at 50 rows.

A daily report trend longer than 14 days is shown in 7-day chunks from the start of the range, labelled with each chunk's date range.

### Navigation
Above the sidebar foot sits a "Support me on Ko-fi" row (`SupportLink`), styled like a navigation link (muted `text-sm`, hover fill) so it belongs to the sidebar; the only colour is Ko-fi's mark, the white cup with a red heart, drawn as inline SVG (`kofi-cup`, `kofi-heart`, `kofi-ink` tokens). When the sidebar is collapsed it is the cup alone with a tooltip. Under it sits the Notifications row, built from the same row style (`sidebarRowClass` in `lib/navigation.ts`) with a bell and, while anything is unread, a small red count pill at its end; collapsed, it is the bell alone with the count as a corner badge. A lone icon button there looked stray beside the full-width rows. It is a plain external link, never Ko-fi's widget script, so nothing loads from Ko-fi until it is opened. An administrator hides it for everyone under Settings, Installation, General (`supportLinkEnabled`); otherwise each browser can hide it under Settings, Personal, Appearance (`supportLinkHidden` in `jx-preferences`). Sidebar links are 12px-rounded semibold muted rows with a 16px icon and an `accent` fill on hover; the current page is a lifted chip: `card` fill, a 2px `edge` outline, `shadow-pop-sm` and bold ink. On the phone strip the current link scrolls itself into the middle of the strip, so it is never off-screen. A hub entry is current on any of its pages. No colored stripe. The user's initials sit in a 32px indigo tile with 8px corners in the sidebar foot, followed by the name, the email and a muted up-down chevron that marks the tile as a menu.

On a page of a hub with more than one visible page, `PageHeader` shows the hub's name as the `h1` and a strip of tab links (`HubTabs`) under the title row (below `sm` the tabs come straight under the title and the page's actions follow them, so the tabs that say where you are come before the controls): muted `text-sm` medium labels, each after its page's 16px navigation icon, 20px apart in one row that scrolls sideways rather than wrapping, over a 1px ink rule, the current one in semibold ink with a 2px ink underline and `aria-current="page"`, the same look as `TabsList`. A hub page shows no description line: the tabs already say where you are. Sub-routes such as a single debt carry no tabs. Every tab carries an icon, the dialog tabs of `TabsList` included. Moving between tabs of one hub keeps the title still, slides the underline to the new tab and cross-fades the labels while only the page below changes. Sidebar and phone-strip links cross-fade between their active and inactive look over 220ms as part of the page transition, and section-nav links ease their fill and colour over 200ms. Every underline that marks the current item slides instead of jumping: `TabsList` draws one Base UI indicator bar (`TabsPrimitive.Indicator`) positioned from Base UI's `--active-tab-left` and `--active-tab-width`, easing over 300ms.

The Settings section nav (`SectionNav`) lists its links in labelled groups: Personal, Shared and Installation. From `lg` it is a sticky column with a muted `text-xs` label over each group; below that it is one horizontally scrolling row without labels. Its links are 12px-rounded semibold rows with an `accent` hover, and the current section is the same lifted chip as the sidebar's (`card` fill, `edge` outline, `shadow-pop-sm`, bold ink), scrolled into view on the phone row.

### Landing page
The signed-out pages at `/` (`LandingPage`) and `/features` (`FeaturesPage`) are the one Persuade surface. They keep this system's palette, type pair and components, and take four exceptions that hold on these two pages only:
- **An indigo band.** `LandingShell` opens each page with a full-width `bg-hero` band (`--hero`, a deeper Ledger Indigo, with `--hero-foreground` paper and `--hero-muted`; both themes define them) holding the header and the hero. Its lower edge is torn like the receipt in the bird's beak, a row of 24px indigo teeth (`TornEdge`) that the showcase cards overlap; it closes the band in dark too, with no hairline. The sign-in, setup and password pages repeat it on a shorter band that holds the large stacked lockup and the toggles, their card overlapping the torn edge; those two bands are the only places the receipt's torn edge appears in the product. The header holds the lockup (the bird alone below `sm`), a "Features" and a "Sign in" link, and the toggles, each at least 44px tall. The `on-hero` utility re-points the colour tokens inside it, so the lockup, toggles, primary button (paper fill, indigo label, a pale indigo press edge) and outline button (transparent fill, a translucent paper outline, a deep indigo drop edge) work on indigo without variants.
- **Display headlines.** The display title is `text-display-sm` (3.5rem) from `sm` and `text-stat-lg` on phones; `/features`, which has no showcase beside it, goes up to `text-display` (4.75rem) from `lg`. On `/` the headline stays at 3.5rem so the sample ledger, the proof, keeps the weight.
- **Lifted showcase cards.** `ShowcaseCard` (`features/landing/showcase`) is a sticker card like the product's sections: 20px corners, a 2px `edge` outline and the `shadow-pop-lg` drop edge: the sample ledger, net worth, budgets, statement import, settle-up and reminder cards. On `/` the ledger stands beside a column of net worth, budgets and the import card, and the stage runs past the band's lower edge onto the paper; below `sm` only the ledger shows, so the band stays short. Card titles are labels, not headings: each card is a region named by its title, so it adds nothing to the page outline. An over-budget row says "€12 over" as well as turning red, and no card holds a control that looks clickable. The ledger's "Sample data" tag is the only label for the sample figures; the band carries no caption. Cards lay their rows out by their own width (container queries): the ledger card shows its date column from a 24rem content width and the mobile ledger-list shape below it. The page column is `max-w-7xl` so the stage has room. 
- **One orchestrated intro.** Cards enter with `animate-card-in` 160ms apart, the ledger rows with `animate-settle-in`, meters fill with `meters-grow` and the net's double rule draws with `animate-rule-draw`; everything is `motion-safe`, and nothing moves after load.

Below the band, `/` gives "How it works" as three numbered steps over an ink rule, each number in a 40px outlined circle with the `shadow-pop-sm` edge, never a filled or coloured tile. Its facts follow as a definition list of five columns between ink rules, split by hairlines from `lg` and two to a row below it, each figure in the display face at `text-stat` above its label; the sample net stays the only double-ruled total. The feature groups follow as outlined cards with the `shadow-pop` edge, four to a row from `lg`: the group name, an arrow and its feature titles on a muted line, kept whole with a middot after each. The group name's link stretches over the card, which rises 2px onto `shadow-pop-lg` on hover; they are the only cards on these pages that are links. `/features` shows one group at a time: its pill tabs sit in the band under the lead as outline buttons, the chosen one in the primary fill with its press edge, and they scroll sideways below `sm`. The group's serif `text-page-title` heading, a muted feature count and its showcase card stand in a sticky 4fr column beside the features as outlined cards (`shadow-pop`) of a `text-base` title, a muted sentence and, under a hairline, a "For example:" line in ink, two to a row from `sm`. Both pages end with the large stacked lockup as a centred sign-off (`SignOff`), the same row of titled outline actions and a hairline-topped footer. The page cannot reuse `TransactionsTotalsLine`, `SignedAmount` or `TransactionAmount`, because they read the reporting currency from a signed-in endpoint, so the cards format euros themselves and copy their look. No icon tiles, no screenshots, no gradients.

## Do's and Don'ts

### Do:
- **Do** start every page section with `Section` and a `SectionTitle`.
- **Do** right-align amounts and keep them on one line.
- **Do** use `text-expense` for validation and error text as well; `destructive` is a fill color and fails text contrast in the dark theme.
- **Do** use `text-income` / `text-expense` for money text and `Tag`/`Meter` for status and progress.
- **Do** keep row actions as ghost icon buttons with an `aria-label`, which becomes their tooltip, and let `RowActions` fold three or more into its menu.

### Don't:
- **Don't** use soft blurred shadows on page content; lift it with the solid drop edge, and never nest cards.
- **Don't** add circular or rounded-square icon tiles in rows.
- **Don't** mix square corners into the rounded system.
- **Don't** color rows, bars or categories for variety.
- **Don't** use the display role outside titles and lead figures.

Lint enforces the rules that regress most often: `transition-all`, `text-destructive`, ghost buttons with a text label, a native `title` on an interactive element, and a literal decimal placeholder (the `jx` rules in [the tech stack](docs/tech-stack.md)).

### Export and import
Exports sit behind one small outline "Export" button (`ExportMenu`) on Transactions and Reports. Its popover is headed "Choose a format" and lists CSV and PDF, each with a one-line hint. Bank statement import has no page or navigation entry. The "Import and export" section under Personal on the Settings page, shown to every user, holds an "Import data" panel with an outline "Import bank statement" button, and below it an "Export your data" panel with an outline "Download my data" link and an "Include attached files" checkbox. It opens `ImportDialog`, which first lists the statements waiting in the import inbox and the providers (Swedbank, camt.053, any bank's CSV and each saved CSV mapping), and then runs the upload at the default narrow dialog width, widening to `sm:max-w-6xl` only once a review or a column mapping is on screen.
