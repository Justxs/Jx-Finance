# Interface and command palette: decisions

Related: feature page [Interface](../features/interface.md); architecture [Visual system and motion](../architecture/visual-system.md), [Accessibility and keyboard shortcuts](../architecture/accessibility.md).

## Current

### Design

Friendly, cartoon-soft surfaces (outlined cards with a solid drop edge, pill buttons that press down, one rounded typeface), compact rows, semantic colors, mobile navigation; no external fonts. Two-way choices are segmented controls and category pickers are searchable comboboxes. Password and secret fields have an eye button that shows the typed text. Active ledger filters show as removable chips above the rows. Statement import opens from the ledger header and account rows as well as Settings. Amounts can be hidden per browser: the formatter hooks replace the digits with `•••••` and keep the sign and the currency, while inputs and raw text keep their values. Buttons with a text label are outlined unless they are the primary or a filled destructive action, and ghost buttons are icon-only. A row with three or more actions has one menu button; form actions in a dialog stick to the bottom of its body; column filters hold a draft applied with Apply; the pager states the row range and total and adds a page number field from five pages on; a ledger row's category changes in its cell; the accounts table carries each account's share and a Total row instead of a separate panel. Every signed-in route has a pending skeleton that mirrors its page, and stale content dims after 150 ms with `aria-busy`. Shared surfaces are React components and `cva` variants built from Tailwind utilities, with no `@layer components`. Per-browser preferences are one `jx-preferences` row in a local-storage collection

### Navigation

At most eight sidebar entries: Dashboard, Transactions and Accounts on their own, the hubs Categories (Categories, Tags, Rules), Plan (Budgets, Goals, Recurring entries), Wealth (Net worth, Investments) and Reports (Overview, Month close), and Settings at the bottom. A hub's pages keep their own routes and shortcuts and appear as tabs under the hub's title. Settings is one page for everyone over `/profile`, `/households`, `/users` and `/settings`, with a section nav grouped into Personal, Shared and Installation (administrators). The sidebar foot keeps only the notification bell, the collapse control is a handle on the sidebar's right border, and language, theme, keyboard shortcuts and sign-out are in an account menu on the user tile

### Command palette

One dialog on `Mod+K` over every page, the only shortcut with a modifier and the only one that fires while a field has focus: the pages and sections from a table beside the entries, the accounts, categories and tags from the lists the client already holds, and the actions that exist today, each row gated by the caller's role and the installation's feature switches. Matching is case- and accent-insensitive and fuzzy, ordered by how close the match is and then by what was used recently; the last eight choices live in `jx-preferences`. It loads its four lists when it first opens, never on page load, and adds no endpoint. Typing an amount and a payee offers quick add, parsed in the browser, which opens the ordinary add dialog filled in with an expense for today on the account this browser last used, and the category from a rule, the import's recall or a learned guess, in that order. Any text also offers a last row that opens the ledger searched for it

## Log

Newest first. Each entry is a choice between real alternatives: what was chosen, what was rejected, and why.

Older entries are in the git history of this file (`git log -p -- docs/decisions/interface.md`).

- **2026-12-29.** Give every password and secret field a show/hide eye button, using Base UI 1.10's Password Field (still marked preview, imported as `PasswordFieldPreview`) inside `PasswordInput`, which `TextField` renders for `type="password"`.
  - Rejected: Keeping plain password inputs; a hand-written toggle that swaps the input's `type`, which would need its own pressed state, its own `autocomplete` handling and its own hide-on-submit; waiting for the component to leave preview.
  - Why: The owner asked for the newest features of the updated packages. Long secrets such as bot tokens and API keys are hard to type blind, and the component turns `autocomplete` off while the text shows and hides it again on submit, which a hand-written toggle would have to copy. Every use goes through one component, so a rename when it leaves preview is a one-line change.
- **2026-12-22.** Show the features page one group at a time behind pill tabs, each feature as a card, and show the groups on the landing page as cards that open their tab.
  - Rejected: One long page of all 37 features with a row of jump links; per-feature links in a plain list on the landing page.
  - Why: The owner asked for a better way to show all features, after earlier asking for less text to read. One long page put about 110 lines of text in front of a visitor; a tab shows four to seven cards, and the group stays in the address so a link or the back button reopens it.
- **2026-12-19.** Give Plum, Sepia and Graphite their own paper and a clearly coloured accent (berry, burnt orange, charcoal on cool grey) instead of hue-rotating the default at the same lightness.
  - Rejected: Keeping the rotated copies; adding more palettes.
  - Why: The owner found the three alternatives too alike: near-white paper and near-black accents left only a faint tint between them. The contrast test still guards every pair in both themes.
- **2026-12-19.** Put the balance summary first on the dashboard and fold the month-close prompt into a one-line strip under it, opened with "Show details".
  - Rejected: Keeping the full prompt above the cards; making the prompt a movable dashboard card.
  - Why: A design review found the open checklist pushed the balance below the fold for days after each month ended. The owner chose balance first and chores below; the strip still shows the status and count, so nothing is hidden, and the prompt stays outside the customiser because it comes and goes by itself.
- **2026-12-19.** Replace the editorial "Household Ledger" look with a cartoon-soft one: warm cream paper, outlined white cards with a solid drop edge, Nunito throughout, vivid indigo for action, pill buttons and tags, rounded meters and chart bars, springier motion.
  - Rejected: A comic style with thick ink outlines and hard black shadows; keeping the serif pairing and only rounding corners.
  - Why: The owner found the restrained design cold and asked for something more cartoonish and smooth. Ink outlines on every card fight the dense tables, and rounded corners alone did not change the feel. The semantic colour rules and contrast checks stay as they were.
- **2026-12-15.** Keep search visible on the ledger and group occasional actions under More. In the entry dialog, lead with amount and date and reveal optional fields when they carry values.
  - A button for each action crowded out the ledger on laptops. Always showing every optional field pushed the ordinary save action beyond a phone screen.
- **2026-10-04.** The dashboard moves to `/dashboard` and `/` becomes the landing page's own public route; a signed-in visit to `/`, `/login` or `/features` goes to `/dashboard`. This replaces the `/welcome` route reached through a route mask.
  - Rejected: Keeping the dashboard at `/` with the masked `/welcome`; rendering the dashboard or the landing page from `/` by session state
  - Why: The owner wants the signed-in home to have its own address. With the dashboard off `/`, every path still sits on one side of sign-in, which is what the root layout and the sign-in splash rely on, and the mask with its second address is no longer needed.
- **2026-10-04.** The signed-out landing and features pages take four exceptions to the design system: a full-width navy band, serif display headlines above the lead-figure scale, lifted showcase cards with a shadow, and one orchestrated load animation. The app itself keeps the flat, paper-first rules.
  - Rejected: Staying inside the system (paper ground, navy only on controls, the headline capped at the lead figure, one flat sample panel); a separate marketing look with its own colours and fonts
  - Why: The owner found the in-system page too weak to persuade a stranger. The exceptions reuse the brand's own navy and paper pairing (the app icon), its serif and its real components, so the pages still read as Jx Finance while giving the first screen a peak; they are scoped to the two pages by `LandingShell`, `on-hero` and `ShowcaseCard`.
- **2026-10-04.** A signed-out visit to `/` shows a landing page, served by its own public route `/welcome` and reached through a route mask, so the address stays `/`; a signed-out visit to any other private page still goes to `/login`.
  - Rejected: Rendering the dashboard or the landing page from the `/` route by session state; redirecting guests to a visible `/welcome`; keeping `/` a redirect to `/login` and linking the landing page from the sign-in card
  - Why: The root layout and the splash that covers crossing the sign-in boundary decide the side of a page by its path, and `/` on both sides would break that check on sign-out. A visible `/welcome` puts a second address on the front door, and a link from the sign-in card hides the page from the strangers it is for. The mask keeps every path on one side of sign-in and the front door at `/`.
- **2026-10-03.** The command palette's search box and list are Base UI's `Autocomplete`, inline and always open, instead of a hand-written combobox with its own active index and key handler. `Home` and `End` now move the caret in the box rather than jumping to the first and last row
  - Rejected: Keeping the hand-written listbox; Base UI `Combobox`; restoring `Home` and `End` with a key handler around the input
  - Why: The library already keeps the active descendant, the scrolling, pointer highlighting and Enter in step with the ARIA, which the palette had to keep in step by hand, and its own documentation shows this exact command palette. `Combobox` is for choosing a value, while the palette's box is free text whose rows run an action, which is `Autocomplete`'s model. A key handler on the input would bring back the code the change removed, and moving the caret is what `Home` and `End` do in an editable combobox in the ARIA practices
