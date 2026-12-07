# Hisabo product plan

Drafted 2026-10-26 from a review of EveryDollar, PocketGuard, and Monarch, against what Hisabo has today. This is the working list we will tackle piece by piece. Status column is updated as items land.

Hisabo's position stays the same throughout: local-first, your data on your computer, no account required, Excel as the export. Anything that needs a server (bank sync, partner access, multi-device) is a later, optional tier and is marked as such.

## 1. Where Hisabo stands today

- One profile = one ledger, with a budget template or a mortgage template.
- Monthly transactions (income, expense, refund), monthly category budgets that carry forward, custom categories, savings figure, cash flow chart, spending donut, calendar heat map, searchable table, Excel export.
- Mortgage planner: loan details, extra and one-time payments, escrow, payoff timeline, balance chart, home sale estimate, improvements log.
- Nav items Transactions, Budgets, and Year in review scroll to sections of the overview; they are not pages.
- No accounts, no goals, no debts beyond the mortgage, no recurring bills, no onboarding.

## 2. Feature enhancements

Priority: P1 next, P2 after, P3 later or commercial tier. Backend notes name the storage change, since every feature here needs a new XML document or a new field in the ledger.

### 2.1 Navigation and pages (P1)

| Feature | What it is | Backend |
|---|---|---|
| Real pages with routes | Overview, Transactions, Budgets, Year in review, Goals, Debts, Recurring, Accounts, Reports become their own URLs. Back button and deep links work. | None. Router in the frontend. |
| Month navigator | Prev and next arrows plus a month dropdown on every page, with the month tab strip kept on the overview. | None. |
| Side panel for details | A right rail that opens item detail, transaction detail, and add forms without a modal, like EveryDollar's Summary and Transactions panel. | None. |
| Global quick add | One shortcut and one button that adds a transaction from any page. | None. |

### 2.2 Budgeting model (P1)

| Feature | What it is | Backend |
|---|---|---|
| Budget groups | Categories grouped under Income, Giving, Savings, Housing, Transport, Food, Lifestyle, Insurance, Debt. Collapsible, reorderable, with group totals. | `budget-categories.xml` gains a `group` attribute and group order. |
| Left to budget | Zero-based figure at the top: income planned minus everything assigned. Turns green at zero. | Computed. Needs planned income per month. |
| Planned income | Income lines with planned amounts, separate from actual income received. | Month gains `plannedIncome` entries. |
| Planned, spent, remaining | Every category row shows all three, with the column headers toggling which one is emphasized. | Computed. |
| Inline amount editing | Click a planned amount and type. No dialog. Enter saves, Escape cancels. | None. |
| Item detail panel | Click a category to open its panel: remaining, spent of planned, this month's transactions, notes, and a "carry remaining forward" option. | Category notes stored in the catalog. |
| Copy last month and reset | Start a new month from the previous plan, or reset the month to zero. Carry-forward already exists; this makes it visible. | Endpoint to copy budgets. |
| Budgets page | Year grid of categories by month, manual months highlighted, carried months muted, spent bar per cell. Already mocked. | None. |
| Budget templates | Starter budgets for a new profile: Simple, Family, Student, Debt payoff. | Template definitions in the backend. |

### 2.3 Transactions (P1 and P2)

| Feature | Priority | What it is | Backend |
|---|---|---|---|
| Transactions page | P1 | Whole year in one list, month chips, search, category, account, and type filters, day groups with subtotals. Already mocked. | None. |
| Needs review | P2 | New transactions start unreviewed. A checkmark marks them reviewed. The page shows "5 need review". | Transaction gains `reviewed`. |
| Tags | P2 | Small labels on a transaction: bill, subscription, cash, reimbursable, work. Filterable. | Transaction gains `tags`. |
| Notes and memo | P2 | Free text on a transaction, searchable. | Transaction gains `note`. |
| Split transactions | P3 | One purchase across two categories. | Transaction gains child lines. |
| Bulk edit | P2 | Select several, change category or account, or delete. | Batch endpoint. |
| CSV import and export | P2 | Import a bank CSV with column mapping and duplicate detection. Export CSV alongside Excel. | Import endpoint with preview. |
| Refund handling | Done | Negative expense shown as refund. | Done. |

### 2.4 Recurring bills and subscriptions (P2)

| Feature | What it is | Backend |
|---|---|---|
| Recurring items | Name, amount, category, account, cadence (weekly, monthly, yearly, custom), next due date, optional end date. | New `recurring.xml` per profile. |
| Upcoming view | "Bills, $5,100 remaining due" and "Subscriptions, $59 remaining due", each item with "in 5 days". On the overview as a small panel and on its own page. | Computed from recurring items and this month's transactions. |
| Mark paid | One click creates the transaction and advances the next due date. | Endpoint. |
| Detect recurring | Suggest recurring items from repeated descriptions and amounts in the ledger. | Analysis endpoint. |
| Reminders | Local notification or a badge on the nav item when something is due within three days. | None. |

### 2.5 Goals (P2)

| Feature | What it is | Backend |
|---|---|---|
| Savings goals | Name, target amount, target date, icon or photo, monthly contribution, linked savings category. | New `goals.xml` per profile. |
| Progress | Saved so far, percent, months left at the current pace, on track or behind. | Computed from contributions. |
| Contributions | Log a contribution, or link a savings transaction to a goal. | Transaction gains optional `goalId`. |
| Goal cards on the overview | Two or three goals with progress bars in a panel. | None. |

### 2.6 Debts (P2)

| Feature | What it is | Backend |
|---|---|---|
| Debt list | Each debt with a type (credit card, auto, student loan, bank loan, medical, family, real estate, IRS, 401(k) loan, other), balance, minimum payment, rate, original balance. The mortgage profile's loan appears here as a real estate debt. | New `debts.xml` per profile. |
| Payoff planner | Avalanche versus snowball side by side: total paid, total interest, percent paid in interest, months to debt-free, debt-free date, with the better option marked. Extra monthly amount slider. | Calculation endpoint, reusing the mortgage amortization code. |
| Debt in the budget | Minimum payments appear as planned lines in the Debt group. | Link from debt to a category. |
| Debt-free timeline | The mortgage planner's payoff timeline, generalized to all debts. | Computed. |

### 2.7 Accounts and net worth (P3)

| Feature | What it is | Backend |
|---|---|---|
| Manual accounts | Checking, savings, credit card, cash, investment, property, with a starting balance. Transactions update balances. | New `accounts.xml`. The transaction `account` field becomes an account id. |
| Net worth | Assets minus liabilities, monthly snapshots, a line chart. | Snapshot on month close. |
| Reconcile | Enter the statement balance and see the difference. | None. |
| Bank sync | Plaid or similar. Needs a hosted service and is not local-first. Commercial tier only. | Separate service. |

### 2.8 Reports and insights (P2 and P3)

| Feature | Priority | What it is |
|---|---|---|
| Year in review page | P1 | Year tiles, monthly bars, month table, category share. Already mocked. |
| Cash flow Sankey | P2 | Income on the left flowing into groups and categories on the right, for a month or a year. |
| Trends | P2 | Category spending over the last 6 or 12 months, with average and this month marked. |
| Safe to spend | P2 | Income minus planned bills, debt payments, goal contributions, and spending so far, shown as one number on the overview. |
| Insights | P3 | Short generated observations: "Transport is 40% above your 6-month average", "You hit your Food budget 4 months running". |
| Comparisons | P3 | This month versus last month and versus the same month last year. |

### 2.9 Paycheck planning (P3)

Plan the month by paycheck: enter pay dates and amounts, assign bills and contributions to each paycheck, see what is left after each one.

### 2.10 Collaboration (P3, commercial)

A partner sees and edits the same profile. Requires accounts and sync, so it belongs to a hosted tier. Local-first alternative for now: a shared data folder on a synced drive, with the existing file lock.

### 2.11 Onboarding and help (P1)

| Feature | What it is |
|---|---|
| First-run wizard | Name the profile, pick a template, enter planned income, confirm categories and budgets, add the first transaction. Five short steps. |
| Sample ledger | A clearly labelled demo profile to explore before adding real data. Exists as a backend flag; make it a button. |
| Empty states | Every page has one, with the next action. The overview has it now. |
| In-app tips | A dismissible card per page explaining the one idea on it, like carry-forward or left to budget. |

### 2.12 Platform (P2 and P3)

| Feature | Priority | What it is |
|---|---|---|
| Light theme parity | P1 | Every new piece checked in light mode. |
| Mobile layout | P2 | Phone-width layouts for every page, bottom nav, quick add as a sheet. |
| Installable app | P3 | PWA manifest and offline shell. The backend still runs locally. |
| Backup and restore | P2 | One button to zip the data folder with a date, and one to restore. |
| Data import | P3 | Import from EveryDollar, YNAB, or Monarch CSV exports. |
| Keyboard shortcuts | Done for N and arrows | Extend to search, pages, and the side panel. |

### 2.13 Commercial tiers (later)

- Free: everything local, one computer, unlimited profiles.
- Plus: bank sync, multi-device sync, partner access, hosted backup. Needs a server, accounts, and billing. Design the data model now so a profile can be synced later: stable ids everywhere, no browser-only state.

## 3. Visual changes

Keep the current dark, card-based look. These are additions and corrections, not a restyle.

Navigation and shell

- Sidebar grows to the full set of sections with one icon each: Overview, Transactions, Budgets, Recurring, Goals, Debts, Accounts, Reports, and Mortgage planner when the profile has one. Sparkle badges for tier-locked items, as EveryDollar does.
- Month navigator in the top bar on every page: arrows plus a dropdown, with the current month in bold and the year lighter.
- A right rail side panel, 400px, slides in for details and add forms. Modals stay for destructive confirmations only.
- Collapsible sidebar with the state remembered.

Budget view

- "$X left to budget" as a single prominent line at the top of the budget, green when zero, amber when negative.
- Group cards with a header row showing group name, planned, and remaining, with a thin underline progress bar under every item showing spent against planned.
- Planned amounts styled as editable fields on hover, with the amount in accent blue.
- Group colors used consistently in the donut, the legend, chips, and the year grid.

Transactions

- Day group headers with a subtotal on the right.
- Tag pills in small caps-free labels: bill, subscription, cash.
- A review checkmark circle at the left of each row, filled when reviewed.
- Merchant initial avatars stay, with an optional emoji or icon per category.

Goals and debts

- Goal cards with an image or icon on the left, name and target date, saved versus target, a progress bar, and "8 months left" in green when on track.
- Debt rows with a type icon from a fixed set, balance, minimum, and rate.
- Payoff comparison as two cards side by side with a "Best" corner tag on the winner.

Recurring

- A bills card and a subscriptions card, each with "remaining due" and items with "in N days", the soonest first.

Reports

- Sankey for cash flow in the same palette as the categories.
- Four summary tiles above every report: income, expenses, net, savings rate.

Copy and polish

- Sentence case everywhere, no eyebrow labels, no middle-dot meta strings. Already applied to the overview and mortgage planner.
- One load animation per page, motion only in answer to an action otherwise. Already the rule.
- Hover-revealed row actions, tooltips on calendar days and chart points, linked legend and chart hover.
- Every amount in tabular numerals, two decimals in tables, zero decimals in tiles.

## 4. User journey

Hisabo has no login. The equivalent is opening the app and landing on a profile.

First run

1. Open hisabo.localhost. No profiles exist. A welcome screen offers "Set up my budget", "Plan my mortgage", or "Explore a sample".
2. Set up my budget: name the profile, pick a template, enter planned monthly income, review the starter categories and amounts, add the first transaction. Each step is one screen with a progress indicator.
3. Land on the overview with the plan in place and a tip card explaining left to budget and carry-forward.

Daily

1. Open the app. The overview shows left to spend, the pace ruler, and anything due in the next three days.
2. Add the day's entries with quick add or the N shortcut. Each lands in the transaction list and the envelopes update.
3. Review new entries: check them off, fix a category, add a tag or note.

Weekly

1. Look at the envelopes sorted by what's left and the calendar.
2. Mark bills paid from the recurring panel.
3. Move money between envelopes if one is running out. Carry-forward keeps next month unchanged unless you say otherwise.

Monthly

1. On the first of the month, the app offers to copy last month's plan or start from the carried one, and shows last month's result: kept, over or under, best and worst categories.
2. Plan the month: adjust planned income, set amounts until left to budget reads zero, assign goal contributions and debt payments.
3. Reconcile accounts against statements if accounts are in use.

Quarterly and yearly

1. Year in review: trends, category share, savings rate, and the goals and debts timeline.
2. Export the workbook or a backup.

Mortgage profile

1. Open the profile. The planner shows the payoff timeline first.
2. Monthly: enter the statement's escrow, log any one-time payment, save.
3. When considering a sale: open the home sale estimate.
4. The debts page shows the mortgage next to any other debts with one debt-free date.

## 5. Changes to existing features

- Profiles stay as separate ledgers, but a profile grows sections: budget, mortgage, debts, goals, recurring, accounts. The budget or mortgage template becomes the starting section, not a wall.
- Categories gain a group and an optional icon. The default catalog grows to match the groups above, and the catalog editor moves to the Budgets page.
- The transaction `account` enum becomes a reference to a user-defined account once accounts exist. Existing values map to default accounts.
- The overview's spending calendar becomes a toggle on the Transactions page rather than a permanent panel, once recurring and goals need the space.
- Excel export gains sheets for goals, debts, recurring, and accounts.
- Every new XML file follows the ledger's pattern: schema version, revision number, lock, atomic replace, a .bak copy.

## 6. Suggested order

1. Phase 1: router and the three pages (Transactions, Budgets, Year in review), budget groups with planned income and left to budget, inline editing, side panel, first-run wizard, light theme parity.
2. Phase 2: recurring bills and subscriptions, goals, debts with the payoff planner, needs review, tags and notes, CSV import and export, backup and restore, mobile layouts.
3. Phase 3: accounts and net worth, Sankey and trends, insights, paycheck planning, data import from other apps.
4. Phase 4: hosted tier design, sync, bank connections, partner access, billing.

## 7. Status

| Item | Status |
|---|---|
| Overview refinements | Done, committed 93ed8f1 |
| Mortgage planner refinements | Done, committed 93ed8f1 |
| Transactions, Budgets, Year in review pages | Mocked on the canvas, not built |
| Everything else | Not started |

## 8. Information architecture (added 2026-11-22)

Problem observed: 13 sidebar items in one flat list, three of which only scroll the overview. The overview is about 4,900px tall and holds hero metrics, profile snapshot (financial position, upcoming bills, goals, needs attention, recent transactions), cash flow, breakdown, budget performance, calendar, income plan, category plan, and the full transaction table. Cash flow, Reports, and Insights each repeat the same three tiles (income, net spending, net cash flow) and their own year and period selectors. The profile switcher appears three times and the "data on your computer" reassurance three times.

Rule: every number lives on exactly one page. The overview summarizes and links, it never copies.

Sidebar, six items:

| Item | Contains | Sub-tabs inside the page |
|---|---|---|
| Home | One screen: left to spend with pace, three small cards (needs attention, due soon, goals), one 6-month cash flow chart, last five transactions. Every card links to its page. | none |
| Budget | The editable monthly plan: groups, planned income, left to budget, planned / spent / remaining, carry-forward. Budget performance, category plan, and income plan merge into this one view. | This month, Year grid |
| Transactions | Full table with review, tags, search, filters, day groups. Spending calendar lives here as a toggle. | List, Calendar |
| Plan | Debts, goals, paychecks, recurring bills. Mortgage planner appears here for mortgage profiles. Empty sections are cards with one action, not whole pages. | Debts, Goals, Paychecks, Recurring, Mortgage |
| Accounts | Manual accounts, investments, net worth. | Accounts, Investments, Net worth |
| Reports | Cash flow, spending, year in review, insights. One period selector, one tile row, shared across the tabs. | Cash flow, Spending, Year, Insights |

Shell changes:

- One global period control in the top bar (month arrows and year), shared by every page. Pages stop rendering their own Year and Period selectors.
- One profile switcher, in the top bar. Remove the sidebar copies.
- One reassurance line, in the footer. Remove the sidebar card and the "saved on your computer" subtitle.
- Page header is the title only. No eyebrow, no repeated profile name.
- A page has at most five panels above the fold. Secondary detail opens in the side panel.
- Sub-tabs are a segmented control under the page title, with the choice remembered per page.

What leaves the overview: cash flow full chart (Reports), spending breakdown donut (Reports), budget performance (Budget), income plan and category plan (Budget), spending calendar (Transactions), the full transaction table (Transactions), savings goals list (Plan). The overview keeps one hero, three cards, one small chart, five rows.
