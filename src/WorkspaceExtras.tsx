import PageIllustration from "./PageIllustration";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { api } from "./api";
import { knownMerchants, loadMerchantSettings, merchantResolver } from "./merchants";
import { categoryMap, categorySpending, money, sum, summarize } from "./data";
import { goalProgress, localDay } from "./planning";
import type { AccountKind, ManualAccount, Plan, Workspace } from "./planning";
import type { BudgetCategory, MonthLedger } from "./types";

function SavingsGoalBadge({ name }: { name: string }) {
  const label = name.toLowerCase();
  const art = /emergency|rainy|safety|health|medical/.test(label) ? "goal-emergency"
    : /home|house|down.?payment|mortgage/.test(label) ? "goal-home"
    : /vacation|travel|trip|holiday/.test(label) ? "goal-travel"
    : /laptop|computer|phone|tech/.test(label) ? "goal-tech" : "snapshot-goals";
  return <span className={`snapshot-row-badge savings-goal-badge goal-art-${art}`} aria-hidden="true"><img src={`/illustrations/${art}.png`} alt="" width="72" height="72" loading="lazy" /></span>;
}

export function CategoryPlanBadge({ name }: { name: string }) {
  const label = name.toLowerCase();
  const art = /housing|home|rent/.test(label) ? "goal-home"
    : /transport|travel|fuel|car/.test(label) ? "goal-travel"
    : /health|insurance|medical/.test(label) ? "goal-emergency"
    : /utilities|internet|phone|software|tech/.test(label) ? "goal-tech"
    : /saving|invest/.test(label) ? "snapshot-goals" : "snapshot-balances";
  return <span className="category-plan-badge" aria-hidden="true"><img src={`/illustrations/${art}.png`} alt="" width="52" height="52" loading="lazy" /></span>;
}

function SnapshotRowBadge({ kind }: { kind: "balances" | "bills" | "goals" | "attention" | "recent" }) {
  return <span className={`snapshot-row-badge badge-${kind}`} aria-hidden="true"><img src={`/illustrations/snapshot-${kind}.png`} alt="" width="48" height="48" loading="lazy" /></span>;
}

const empty: Workspace = {
  accounts: [],
  activity: [],
  income: {},
  hiddenCards: [],
};
const usd = (value: number) => money(value, 2);
const kinds: Record<AccountKind, string> = {
  CHECKING: "Checking",
  SAVINGS: "Savings",
  CASH: "Cash",
  CREDIT: "Credit card",
  LOAN: "Loan",
  INVESTMENT: "Investment",
};
export function accountBalance(account: ManualAccount, workspace: Workspace) {
  return sum([
    account.opening,
    ...workspace.activity.map((entry) =>
      entry.account === account.id
        ? entry.destination
          ? -entry.amount
          : entry.amount
        : entry.destination === account.id
          ? entry.amount
          : 0,
    ),
  ]);
}
function useWorkspace(profile: string, active = true) {
  const [plan, setPlan] = useState<Plan>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, reload] = useState(0);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    setPlan(undefined);
    setError("");
    api
      .planning(profile, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setPlan(result);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, [profile, version, active]);
  useEffect(() => {
    const sync = (event: Event) => {
      const result = (event as CustomEvent<{ profile: string; plan: Plan }>)
        .detail;
      if (result.profile === profile)
        setPlan((previous) =>
          !previous || result.plan.revision >= previous.revision
            ? result.plan
            : previous,
        );
    };
    window.addEventListener("hisabo:workspace-saved", sync);
    return () => window.removeEventListener("hisabo:workspace-saved", sync);
  }, [profile]);
  const workspace = plan?.workspace ?? empty;
  async function save(changes: Partial<Workspace>) {
    if (!plan || busy) return false;
    setBusy(true);
    setError("");
    try {
      const saved = await api.savePlanning(profile, {
        ...plan,
        workspace: { ...workspace, ...changes },
      });
      window.dispatchEvent(
        new CustomEvent("hisabo:workspace-saved", {
          detail: { profile, plan: saved },
        }),
      );
      return true;
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not save changes.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  function feedback() {
    return error ? (
      <div role="alert" className="form-error">
        {error}{" "}
        <button
          type="button"
          className="secondary-button"
          onClick={() => reload((value) => value + 1)}
        >
          Reload
        </button>
      </div>
    ) : (
      !plan && <p role="status">Loading profile data…</p>
    );
  }
  return { plan, workspace, busy, save, feedback };
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="planning-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Amount({
  name,
  value,
  minimum = -100000000,
}: {
  name: string;
  value?: number;
  minimum?: number;
}) {
  return (
    <input
      type="number"
      name={name}
      min={minimum}
      max={100000000}
      step=".01"
      defaultValue={value}
      required
    />
  );
}

export function AccountsWorkspace({
  profile,
  name,
}: {
  profile: string;
  name: string;
}) {
  const { plan, workspace, busy, save, feedback } = useWorkspace(profile);
  const [editor, setEditor] = useState<ManualAccount | "new">();
  const [entry, setEntry] = useState<"adjustment" | "transfer">();
  const [archive, setArchive] = useState(false);
  const active = workspace.accounts.filter((account) => !account.archived);
  const listed = workspace.accounts.filter(
    (account) => account.archived === archive,
  );
  const [selected, setSelected] = useState("");
  const history = workspace.activity
    .filter(
      (item) =>
        !selected || item.account === selected || item.destination === selected,
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const accountName = (id: string) =>
    workspace.accounts.find((account) => account.id === id)?.name ?? id;
  const editing = editor === "new" ? undefined : editor;
  return (
    <section className="planning-page accounts-studio">
      <header className="page-heading illustrated-page-heading">
        <div>
          <span className="overline">{name} workspace</span>
          <h1>Accounts</h1>
        </div>
        <PageIllustration page={"accounts"} />
        <button
          type="button"
          className="primary-button"
          disabled={!plan || busy}
          onClick={() => setEditor("new")}
        >
          Add account
        </button>
      </header>
      {feedback()}
      {plan && (
        <div className="planning-content" inert={busy}>
          <section className="panel planning-panel accounts-balances">
            <header className="snapshot-card-header"><div><span className="snapshot-eyebrow">Your money, together</span><h2>Account balances</h2></div><span className="snapshot-art-stage"><img src="/illustrations/account-checking.png" alt="" width="140" height="140" /></span></header>
            <p>
              Enter assets as positive balances and money owed as negative
              balances. These accounts track manual activity separately from the
              monthly ledger.
            </p>
            {editor && (
              <form
                className="planning-form"
                key={editing?.id ?? "new"}
                onSubmit={async (event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  const account: ManualAccount = {
                    id: editing?.id ?? crypto.randomUUID(),
                    name: String(data.get("name")).trim(),
                    institution: String(data.get("institution")).trim(),
                    type: data.get("type") as AccountKind,
                    opening: Number(data.get("opening")),
                    archived: editing?.archived ?? false,
                  };
                  if (
                    await save({
                      accounts: editing
                        ? workspace.accounts.map((item) =>
                            item.id === editing.id ? account : item,
                          )
                        : [...workspace.accounts, account],
                    })
                  ) {
                    setArchive(account.archived);
                    setEditor(undefined);
                  }
                }}
              >
                <div className="planning-fields">
                  <Field label="Account name">
                    <input
                      name="name"
                      maxLength={80}
                      required
                      defaultValue={editing?.name}
                    />
                  </Field>
                  <Field label="Institution (optional)">
                    <input
                      name="institution"
                      maxLength={80}
                      defaultValue={editing?.institution}
                    />
                  </Field>
                  <Field label="Account type">
                    <select
                      name="type"
                      defaultValue={editing?.type ?? "CHECKING"}
                    >
                      {Object.entries(kinds).map(([key, label]) => (
                        <option value={key} key={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Opening balance">
                    <Amount name="opening" value={editing?.opening ?? 0} />
                  </Field>
                </div>
                <div className="planning-actions">
                  <button className="primary-button">Save account</button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setEditor(undefined)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
            <div className="planning-actions">
              <button
                type="button"
                className="secondary-button"
                aria-pressed={!archive}
                onClick={() => setArchive(false)}
              >
                Active accounts
              </button>
              <button
                type="button"
                className="secondary-button"
                aria-pressed={archive}
                onClick={() => setArchive(true)}
              >
                Archived accounts
              </button>
            </div>
            {!listed.length ? (
              <p>
                {archive
                  ? "No archived accounts."
                  : "Add an account to track its balance."}
              </p>
            ) : (
              <ul className="planning-milestones account-card-grid">
                {listed.map((account) => (
                  <li className="account-balance-card" key={account.id}>
                    <img className="account-card-art" src={`/illustrations/account-${account.type === "SAVINGS" ? "savings" : account.type === "CREDIT" ? "credit" : "checking"}.png`} alt="" width="96" height="96" />
                    <span className="account-card-name">
                      <strong>{account.name}</strong>
                      <br />
                      {kinds[account.type]}
                      {account.institution && ` · ${account.institution}`}
                    </span>
                    <div className="planning-actions">
                      <strong className="account-card-amount">{usd(accountBalance(account, workspace))}</strong>
                      <button
                        type="button"
                        className="secondary-button"
                        aria-label={`Edit ${account.name}`}
                        onClick={() => setEditor(account)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() =>
                          void save({
                            accounts: workspace.accounts.map((item) =>
                              item.id === account.id
                                ? { ...item, archived: !item.archived }
                                : item,
                            ),
                          })
                        }
                      >
                        {account.archived ? "Restore" : "Archive"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="panel planning-panel accounts-history">
            <header className="snapshot-card-header"><div><span className="snapshot-eyebrow">Follow your activity</span><h2>Account history</h2></div><span className="snapshot-art-stage"><img src="/illustrations/account-history.png" alt="" width="140" height="140" /></span></header>
            <div className="planning-actions">
              <button
                type="button"
                className="secondary-button"
                disabled={!active.length}
                onClick={() => setEntry("adjustment")}
              >
                Record adjustment
              </button>
              <button
                type="button"
                className="secondary-button"
                disabled={active.length < 2}
                onClick={() => setEntry("transfer")}
              >
                Record transfer
              </button>
            </div>
            {entry && (
              <form
                key={entry}
                className="planning-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  const account = String(form.get("account"));
                  const destination =
                    entry === "transfer"
                      ? String(form.get("destination"))
                      : null;
                  const amount = Number(form.get("amount"));
                  if (
                    await save({
                      activity: [
                        ...workspace.activity,
                        {
                          id: crypto.randomUUID(),
                          account,
                          destination,
                          amount,
                          note: String(form.get("note")).trim(),
                          date: String(form.get("date")),
                        },
                      ],
                    })
                  )
                    setEntry(undefined);
                }}
              >
                <div className="planning-fields">
                  <Field
                    label={entry === "transfer" ? "From account" : "Account"}
                  >
                    <select name="account">
                      {active.map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  {entry === "transfer" && (
                    <Field label="To account">
                      <select required name="destination" defaultValue="">
                        <option value="" disabled>
                          Select destination
                        </option>
                        {active.map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}
                  <Field
                    label={
                      entry === "transfer"
                        ? "Transfer amount"
                        : "Balance change (+ or −)"
                    }
                  >
                    <Amount
                      name="amount"
                      minimum={entry === "transfer" ? 0.01 : undefined}
                    />
                  </Field>
                  <Field label="Date">
                    <input
                      name="date"
                      type="date"
                      max={localDay()}
                      defaultValue={localDay()}
                      required
                    />
                  </Field>
                  <Field label="Description">
                    <input name="note" required maxLength={120} />
                  </Field>
                </div>
                <div className="planning-actions">
                  <button className="primary-button">Save activity</button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setEntry(undefined)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
            <Field label="History filter">
              <select
                value={selected}
                onChange={(event) => setSelected(event.target.value)}
              >
                <option value="">All accounts</option>
                {workspace.accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </Field>
            {history.length ? (
              <ul className="planning-milestones">
                {history.map((item) => (
                  <li key={item.id}>
                    <span>
                      {item.date} · {item.note}
                      <br />
                      {accountName(item.account)}
                      {item.destination &&
                        ` → ${accountName(item.destination)}`}
                    </span>
                    <strong>
                      {usd(
                        item.destination && selected === item.account
                          ? -item.amount
                          : item.amount,
                      )}
                    </strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No account activity recorded.</p>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

const cards = {
  balances: "Financial position",
  bills: "Upcoming bills",
  goals: "Savings goals",
  attention: "Needs attention",
  recent: "Recent transactions",
};
type Card = keyof typeof cards;

export function OverviewExtras({
  profile,
  month,
  categories,
  mortgageProfile,
  navigate,
}: {
  profile: string;
  month: MonthLedger;
  categories: BudgetCategory[];
  mortgageProfile: boolean;
  navigate: (id: string) => void;
}) {
  const { plan, workspace, busy, save, feedback } = useWorkspace(profile);
  const [merchantCatalog, setMerchantCatalog] = useState(knownMerchants);
  const [merchantSettings, setMerchantSettings] = useState(() => loadMerchantSettings(profile));
  const resolveMerchant = useMemo(() => merchantResolver(merchantCatalog), [merchantCatalog]);
  useEffect(() => {
    const controller = new AbortController();
    void api.merchants("", controller.signal).then(setMerchantCatalog).catch(() => {});
    void api.merchantSettings(profile, controller.signal).then(setMerchantSettings).catch(() => {});
    return () => controller.abort();
  }, [profile]);

  const [mortgage, setMortgage] = useState<number | null>(
    mortgageProfile ? null : 0,
  );
  const [customize, setCustomize] = useState(false);
  useEffect(() => {
    if (!mortgageProfile) return;
    const controller = new AbortController();
    setMortgage(null);
    api
      .mortgage(profile, controller.signal)
      .then((view) => {
        if (!controller.signal.aborted) setMortgage(view.loan?.balance ?? 0);
      })
      .catch(() => {
        /* The display keeps net worth unavailable until the mortgage balance loads. */
      });
    return () => controller.abort();
  }, [profile, mortgageProfile]);
  const today = localDay();
  const accounts = workspace.accounts.filter((account) => !account.archived);
  const cash = accounts.filter((account) =>
    ["CHECKING", "SAVINGS", "CASH"].includes(account.type),
  );
  const balances = accounts.map((account) =>
    accountBalance(account, workspace),
  );
  const liabilities = sum([
    mortgage ?? 0,
    ...balances.filter((value) => value < 0).map((value) => -value),
    ...(plan?.debts.map((debt) => debt.balance) ?? []),
    ...(plan?.finance?.entries
      .filter((entry) => entry.type === "LIABILITY")
      .map((entry) => entry.amount) ?? []),
  ]);
  const assets = sum([
    ...balances.filter((value) => value > 0),
    ...(plan?.finance?.entries
      .filter((entry) => entry.type === "INVESTMENT" || entry.type === "ASSET")
      .map((entry) => entry.amount) ?? []),
  ]);
  const bills = (plan?.finance?.entries ?? [])
    .filter(
      (entry) => entry.type === "BILL" && entry.date && entry.date >= today,
    )
    .sort((a, b) => a.date!.localeCompare(b.date!))
    .slice(0, 4);
  const goals = plan?.goals.filter((goal) => !goal.archived).slice(0, 4) ?? [];
  const over = categories.filter(
    (category) =>
      categorySpending(month, category.id) >
        (month.budgets[category.id] ?? 0) &&
      (month.budgets[category.id] ?? 0) > 0,
  );
  const recent = [...month.transactions]
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
    )
    .slice(0, 4);
  const render = (
    card: Card,
    content: ReactNode,
    destination: string,
    link: string,
  ) =>
    !workspace.hiddenCards.includes(card) && (
      <section className={`panel planning-panel snapshot-${card}`}>
        <div className="snapshot-card-header">
          <div><span className="snapshot-eyebrow">{card === "balances" ? "Your money" : card === "bills" ? "Plan ahead" : card === "goals" ? "Build your future" : card === "attention" ? "Stay on track" : "Your activity"}</span><h2>{cards[card]}</h2></div>
          <div className="snapshot-art-stage" aria-hidden="true"><img src={`/illustrations/snapshot-${card}.png`} alt="" width="160" height="160" loading="lazy" /></div>
        </div>
        <div className="snapshot-card-content">{content}</div>
        <button
          type="button"
          className="text-button snapshot-card-link"
          onClick={() => navigate(destination)}
        >
          {link}<ArrowUpRight size={17} aria-hidden="true" />
        </button>
      </section>
    );
  return (
    <section className="planning-content overview-extras">
      <div className="panel-heading">
        <h2>Profile snapshot</h2>
        <button
          type="button"
          className="secondary-button"
          disabled={!plan}
          aria-expanded={customize}
          onClick={() => setCustomize(!customize)}
        >
          Customize cards
        </button>
      </div>
      {feedback()}
      {plan && (
        <>
          {customize && (
            <div className="panel planning-panel">
              <div className="planning-actions">
                {(Object.keys(cards) as Card[]).map((card) => (
                  <label key={card}>
                    <input
                      type="checkbox"
                      disabled={busy}
                      checked={!workspace.hiddenCards.includes(card)}
                      onChange={(event) =>
                        void save({
                          hiddenCards: event.target.checked
                            ? workspace.hiddenCards.filter(
                                (value) => value !== card,
                              )
                            : [...workspace.hiddenCards, card],
                        })
                      }
                    />{" "}
                    {cards[card]}
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="planning-goals">
            {render(
              "balances",
              <ul className="planning-milestones">
                <li>
                  <span className="snapshot-row-label"><SnapshotRowBadge kind="balances" /><span>Available cash<small>Manual accounts</small></span></span>
                  <strong>
                    {cash.length
                      ? usd(
                          sum(
                            cash.map((account) =>
                              accountBalance(account, workspace),
                            ),
                          ),
                        )
                      : "—"}
                  </strong>
                </li>
                <li>
                  <span className="snapshot-row-label"><SnapshotRowBadge kind="bills" /><span>Outstanding liabilities</span></span>
                  <strong>{mortgage === null ? "—" : usd(liabilities)}</strong>
                </li>
                <li>
                  <span className="snapshot-row-label"><SnapshotRowBadge kind="goals" /><span>Net worth</span></span>
                  <strong>
                    {mortgage === null ? "—" : usd(sum([assets, -liabilities]))}
                  </strong>
                </li>
              </ul>,
              "netWorth",
              "Open net worth",
            )}
            {render(
              "bills",
              bills.length ? (
                <ul className="planning-milestones">
                  {bills.map((entry) => (
                    <li key={entry.id}>
                      <span className="snapshot-row-label"><SnapshotRowBadge kind="bills" /><span>{entry.name}<small>{entry.date}</small></span></span>
                      <strong>{usd(entry.amount)}</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No upcoming planned bills.</p>
              ),
              "paychecks",
              "Open paycheck planning",
            )}
            {render(
              "goals",
              goals.length ? (
                <ul className="planning-milestones">
                  {goals.map((goal) => {
                    const progress = goalProgress(goal, today);
                    return (
                      <li key={goal.id} className="snapshot-goal-row">
                        <div className="snapshot-goal-label"><span className="snapshot-row-label"><SavingsGoalBadge name={goal.name} /><span>{goal.name}</span></span><strong>{Math.round(progress.percent)}%</strong></div>
                        <progress max={100} value={progress.percent} aria-label={`${goal.name} progress`} />
                        <small>{usd(progress.saved)} of {usd(goal.target)}</small>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p>No active savings goals.</p>
              ),
              "goals",
              "Open savings goals",
            )}
            {render(
              "attention",
              <>
                <p className="snapshot-attention-row"><SnapshotRowBadge kind="attention" /><span>
                  {over.length
                    ? `${over.length} categories over budget.`
                    : "No categories with a set budget are over their limits."}</span>
                </p>

              </>,
              "transactions",
              "Open transactions",
            )}
            {render(
              "recent",
              recent.length ? (
                <ul className="planning-milestones">
                  {recent.map((transaction) => {
                    const merchant = resolveMerchant({ ...transaction, type: "EXPENSE" }, merchantSettings);
                    return <li key={transaction.id}>
                      <span className="snapshot-row-label"><span className="snapshot-row-badge snapshot-merchant-logo" aria-hidden="true">
                        <span>{(merchant?.name || transaction.description).slice(0, 1).toUpperCase()}</span>
                        {merchant?.logo && <img key={merchant.logo} src={merchant.logo} alt="" loading="lazy" onError={event => { event.currentTarget.style.display = "none"; }} />}
                      </span><span>{transaction.description}<small>{transaction.date}</small></span></span>
                      <strong>
                        {usd(
                          transaction.type === "EXPENSE"
                            ? -transaction.amount
                            : transaction.amount,
                        )}
                      </strong>
                    </li>;
                  })}
                </ul>
              ) : (
                <p>No transactions this month.</p>
              ),
              "transactions",
              "Open transactions",
            )}
          </div>
        </>
      )}
    </section>
  );
}

const defaultGroups: Record<string, string> = {
  HOUSING: "Essentials",
  FOOD: "Essentials",
  TRANSPORT: "Essentials",
  UTILITIES: "Essentials",
  SHOPPING: "Lifestyle",
  LIFESTYLE: "Lifestyle",
};

export function MonthlyBudgetExtras({
  profile,
  year,
  month,
  previous,
  categories,
  busy,
  onSave,
}: {
  profile: string;
  year: number;
  month: MonthLedger;
  previous?: Record<string, number>;
  categories: BudgetCategory[];
  busy: boolean;
  onSave: (budgets: Record<string, number>) => Promise<boolean>;
}) {
  const {
    plan,
    workspace,
    busy: savingIncome,
    save,
    feedback,
  } = useWorkspace(profile);
  const monthKey = `${year}-${String(month.number).padStart(2, "0")}`;
  const sources = workspace.income[monthKey] ?? [];
  const [incomeEdit, setIncomeEdit] = useState<string>();
  const [budgetEdit, setBudgetEdit] = useState<string>();
  const editing = sources.find((source) => source.id === incomeEdit);
  const totals = summarize(month);
  const plannedIncome = sum(sources.map((source) => source.amount));
  const left = sum([plannedIncome, -totals.budget]);
  const labels = categoryMap(categories);
  const grouped = new Map<string, string[]>();
  for (const category of categories) {
    if (
      !category.active &&
      !(category.id in month.budgets) &&
      !month.transactions.some((t) => t.category === category.id)
    )
      continue;
    const group = defaultGroups[category.id] ?? "Other categories";
    grouped.set(group, [...(grouped.get(group) ?? []), category.id]);
  }
  const activeLimits = (amounts: Record<string, number>) =>
    Object.fromEntries(
      categories
        .filter(
          (category) => category.active || Object.hasOwn(amounts, category.id),
        )
        .map((category) => [category.id, amounts[category.id] ?? 0]),
    );
  const saveIncome = (items: typeof sources) =>
    save({ income: { ...workspace.income, [monthKey]: items } });
  return (
    <div className="planning-content">
      <section className="panel planning-panel income-studio">
        <div className="income-studio-heading"><div><span className="snapshot-eyebrow">Start with what comes in</span><h2>Monthly income plan</h2><p>Plan your income, then give it a purpose.</p></div><img src="/illustrations/snapshot-balances.png" alt="" width="90" height="90" /></div>
        {feedback()}
        {plan && (
          <div className="planning-content" inert={savingIncome}>
            <dl className="finance-metrics">
              <div>
                <img src="/illustrations/snapshot-balances.png" alt="" width="58" height="58" /><dt>Planned income</dt>
                <dd>{usd(plannedIncome)}</dd>
              </div>
              <div>
                <img src="/illustrations/snapshot-recent.png" alt="" width="58" height="58" /><dt>Received</dt>
                <dd>{usd(totals.income)}</dd>
              </div>
              <div>
                <img src="/illustrations/snapshot-goals.png" alt="" width="58" height="58" /><dt>{left < 0 ? "Over assigned" : "Left to assign"}</dt>
                <dd>{sources.length ? usd(Math.abs(left)) : "—"}</dd>
              </div>
            </dl>
            {!!sources.length && (
              <ul className="planning-milestones">
                {sources.map((source) => (
                  <li key={source.id}>
                    <div className="income-source-title"><span className="income-source-art" aria-hidden="true"><img src={/freelance|business|side|contract/i.test(source.name) ? "/illustrations/goal-tech.png" : "/illustrations/snapshot-balances.png"} alt="" width="54" height="54" /></span><span>{source.name}</span></div>
                    <div className="planning-actions">
                      <strong className="income-source-amount">{usd(source.amount)}</strong>
                      <button
                        type="button"
                        className="secondary-button"
                        aria-label={`Edit ${source.name}`}
                        onClick={() => setIncomeEdit(source.id)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="secondary-button"
                        aria-label={`Remove ${source.name}`}
                        onClick={() =>
                          void saveIncome(
                            sources.filter((item) => item.id !== source.id),
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {incomeEdit ? (
              <form
                className="planning-form"
                key={incomeEdit}
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  const source = {
                    id: editing?.id ?? crypto.randomUUID(),
                    name: String(form.get("name")).trim(),
                    amount: Number(form.get("income")),
                  };
                  if (
                    await saveIncome(
                      editing
                        ? sources.map((item) =>
                            item.id === editing.id ? source : item,
                          )
                        : [...sources, source],
                    )
                  )
                    setIncomeEdit(undefined);
                }}
              >
                <div className="planning-fields">
                  <Field label="Income source">
                    <input
                      name="name"
                      required
                      maxLength={80}
                      defaultValue={editing?.name}
                    />
                  </Field>
                  <Field label="Planned amount">
                    <Amount
                      name="income"
                      minimum={0.01}
                      value={editing?.amount}
                    />
                  </Field>
                </div>
                <div className="planning-actions">
                  <button className="primary-button">Save income source</button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setIncomeEdit(undefined)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setIncomeEdit("new")}
                >
                  Add income source
                </button>
              </div>
            )}
          </div>
        )}
      </section>
      <section className="panel planning-panel illustrated-category-plan">
        <div className="category-plan-heading"><div><span className="snapshot-eyebrow">Give every dollar a purpose</span><h2>Category plan</h2></div><img src="/illustrations/snapshot-balances.png" alt="" width="100" height="100" /></div>
        <p>
          Copying a plan uses the prior month’s budget amounts. Each month’s
          actual spending is tracked separately.
        </p>
        {previous && (
          <div>
            <button
              type="button"
              className="secondary-button"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    "Replace this month's category limits with the previous month's plan?",
                  )
                )
                  void onSave(activeLimits(previous));
              }}
            >
              Copy previous month's plan
            </button>
          </div>
        )}
        <div className="budget-envelope-grid">
          {[...grouped.values()].flat().map((category) => {
            const limit = month.budgets[category] ?? 0;
            const spent = categorySpending(month, category);
            const remaining = sum([limit, -spent]);
            return <article className={`budget-envelope ${remaining < 0 ? "envelope-over" : ""}`} key={category}>
              <div className="envelope-art"><CategoryPlanBadge name={labels[category]?.label ?? category} /></div>
              <h3>{labels[category]?.label ?? category}</h3>
              <div className="envelope-planned"><span>Planned</span><div>                          {budgetEdit === category ? (
                            <form
                              className="planning-actions"
                              onSubmit={async (event) => {
                                event.preventDefault();
                                const form = new FormData(event.currentTarget);
                                if (
                                  await onSave(
                                    activeLimits({
                                      ...month.budgets,
                                      [category]: Number(form.get("limit")),
                                    }),
                                  )
                                )
                                  setBudgetEdit(undefined);
                              }}
                            >
                              <Field label="Planned amount">
                                <Amount
                                  name="limit"
                                  minimum={0}
                                  value={limit}
                                />
                              </Field>
                              <button
                                className="secondary-button"
                                disabled={busy}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="secondary-button"
                                onClick={() => setBudgetEdit(undefined)}
                              >
                                Cancel
                              </button>
                            </form>
                          ) : (
                            <button
                              type="button"
                              className="text-button"
                              aria-label={`Edit ${labels[category]?.label ?? category} planned amount`}
                              disabled={
                                busy ||
                                !categories.some(
                                  (item) => item.id === category && item.active,
                                )
                              }
                              onClick={() => setBudgetEdit(category)}
                            >
                              {usd(limit)}
                            </button>
                          )}</div></div>
              <div className="envelope-spent"><span>Spent</span><strong>{usd(spent)}</strong></div>
              <div className="category-usage-track" aria-hidden="true"><i style={{ width: `${limit > 0 ? Math.min(100, Math.max(0, spent / limit * 100)) : spent > 0 ? 100 : 0}%` }} /></div>
              <div className={remaining < 0 ? "finance-warning envelope-remaining" : "envelope-remaining"}>{remaining < 0 ? `${usd(-remaining)} over budget` : `${usd(remaining)} remaining`}</div>
            </article>;
          })}
        </div>
      </section>
    </div>
  );
}
