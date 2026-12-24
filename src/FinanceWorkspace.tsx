import PageIllustration from "./PageIllustration";
import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { api } from "./api";
import MonthPicker from "./MonthPicker";
import { accountBalance } from "./WorkspaceExtras";
import { CashflowChart } from "./Charts";
import {
  categoryMap,
  categorySpending,
  DEFAULT_BUDGET_CATEGORIES,
  money,
  MONTHS,
  sum,
  summarize,
} from "./data";
import { localDay } from "./planning";
import type {
  FinanceEntry,
  FinanceEntryType,
  FinancePlan,
  Plan,
} from "./planning";
import type { YearLedger } from "./types";
import type { MortgageView, MortgageProjectionState } from "./mortgage";
import { resolveMortgageLiability } from "./mortgageBalance";

export const FINANCE_VIEWS = {
  investments: "Investments",
  netWorth: "Net worth",
  cashFlow: "Cash flow",
  paychecks: "Paycheck planning",
  reports: "Reports",
  insights: "Insights",
} as const;
export type FinanceView = keyof typeof FINANCE_VIEWS;
export function isFinanceView(id: string): id is FinanceView {
  return Object.hasOwn(FINANCE_VIEWS, id);
}

const emptyFinance: FinancePlan = { openingBalance: 0, entries: [] };
const labels: Record<FinanceEntryType, string> = {
  INVESTMENT: "Investment",
  ASSET: "Asset",
  LIABILITY: "Liability",
  PAYCHECK: "Paycheck",
  BILL: "Bill",
};
const currency = (value: number) => money(value, 2);
const dateLabel = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Unable to complete the request.";

function Metrics({ items, artwork, artPrefix = "investment" }: { items: [string, ReactNode][]; artwork?: string[]; artPrefix?: string }) {
  return (
    <dl className="finance-metrics">
      {items.map(([label, value], index) => (
        <div key={label}>
          {artwork?.[index] && <img className="investment-metric-art" src={`/illustrations/${artPrefix}-${artwork[index]}.png`} alt="" width="100" height="100" />}
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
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
  min = 0,
  required = true,
}: {
  name: string;
  value?: number | null;
  min?: number;
  required?: boolean;
}) {
  return (
    <input
      name={name}
      type="number"
      min={min}
      max={100000000}
      step="0.01"
      required={required}
      defaultValue={value ?? undefined}
    />
  );
}

function EntryForm({
  entry,
  types,
  close,
  save,
}: {
  entry: FinanceEntry | "new";
  types: FinanceEntryType[];
  close: () => void;
  save: (entry: FinanceEntry) => void;
}) {
  const existing = entry === "new" ? undefined : entry;
  const [type, setType] = useState(existing?.type ?? types[0]);
  const scheduled = type === "PAYCHECK" || type === "BILL";
  return (
    <form
      className="planning-form"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const cost = String(form.get("cost") ?? "");
        save({
          id: existing?.id ?? crypto.randomUUID(),
          name: String(form.get("name")).trim(),
          type,
          amount: Number(form.get("amount")),
          cost: type === "INVESTMENT" && cost !== "" ? Number(cost) : null,
          date: scheduled ? String(form.get("date")) : null,
        });
      }}
    >
      <h2>
        {existing
          ? "Edit entry"
          : `Add ${types.length === 1 ? labels[type].toLowerCase() : "entry"}`}
      </h2>
      <div className="planning-fields">
        <Field label="Name">
          <input
            name="name"
            required
            maxLength={80}
            defaultValue={existing?.name}
          />
        </Field>
        {types.length > 1 && (
          <Field label="Type">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as FinanceEntryType)}
            >
              {types.map((key) => (
                <option key={key} value={key}>
                  {labels[key]}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label={type === "INVESTMENT" ? "Current value" : "Amount"}>
          <Amount
            name="amount"
            value={existing?.amount}
            min={scheduled ? 0.01 : 0}
          />
        </Field>
        {type === "INVESTMENT" && (
          <Field label="Total cost basis (optional)">
            <Amount name="cost" value={existing?.cost} required={false} />
          </Field>
        )}
        {scheduled && (
          <Field label="Date">
            <input
              name="date"
              type="date"
              required
              defaultValue={existing?.date ?? localDay()}
            />
          </Field>
        )}
      </div>
      <div className="planning-actions">
        <button type="button" className="secondary-button" onClick={close}>
          Cancel
        </button>
        <button className="primary-button">Save entry</button>
      </div>
    </form>
  );
}

export function paycheckProjection(
  entries: FinanceEntry[],
  start: string,
  end: string,
  opening: number,
) {
  let balance = opening;
  const rows = entries
    .filter((entry) => entry.date && entry.date >= start && entry.date <= end)
    .sort(
      (a, b) =>
        a.date!.localeCompare(b.date!) ||
        Number(a.type === "PAYCHECK") - Number(b.type === "PAYCHECK"),
    )
    .map((entry) => {
      balance = sum([
        balance,
        entry.type === "PAYCHECK" ? entry.amount : -entry.amount,
      ]);
      return { ...entry, balance };
    });
  const nextPaycheck = rows.find((row) => row.type === "PAYCHECK");
  const beforePayday = rows.filter(
    (row) =>
      !nextPaycheck || (row.date! <= nextPaycheck.date! && row.type === "BILL"),
  );
  return {
    rows,
    closing: balance,
    lowest: Math.min(opening, ...rows.map((row) => row.balance)),
    billsBeforePayday: sum(beforePayday.map((row) => row.amount)),
  };
}

function LedgerViews({
  mode,
  ledger,
  year,
  years,
  month,
  setMonth,
  setYear,
  loading,
  error,
}: {
  mode: FinanceView;
  ledger: YearLedger | null;
  year: number;
  years: number[];
  month: number;
  setMonth: (month: number) => void;
  setYear: (year: number) => void;
  loading: boolean;
  error: string;
}) {
  const now = new Date();
  const [fullYear, setFullYear] = useState(false);
  const period = fullYear ? 0 : month;
  const months =
    ledger?.months.filter((month) => !period || month.number === period) ?? [];
  const summaries = months.map(summarize);
  const income = sum(summaries.map((month) => month.income));
  const expenses = sum(summaries.map((month) => month.expense));
  const net = sum([income, -expenses]);
  const categories = categoryMap(
    ledger?.categories?.entries ?? DEFAULT_BUDGET_CATEGORIES,
  );
  const spending = new Map<string, number>();
  const merchants = new Map<string, number>();
  for (const month of months) {
    for (const transaction of month.transactions) {
      if (transaction.type !== "EXPENSE") continue;
      spending.set(
        transaction.category,
        sum([spending.get(transaction.category) ?? 0, transaction.amount]),
      );
      const merchant = transaction.description.trim() || "Unnamed transaction";
      merchants.set(
        merchant,
        sum([merchants.get(merchant) ?? 0, transaction.amount]),
      );
    }
  }
  const ranked = (entries: Map<string, number>) =>
    [...entries].sort((a, b) => b[1] - a[1]);
  const categoryRows = ranked(spending);
  const previous =
    period > 1
      ? ledger?.months.find((month) => month.number === period - 1)
      : undefined;
  const budgetPressure = months
    .flatMap((month) =>
      Object.entries(month.budgets)
        .map(([category, budget]) => ({
          category,
          month: month.number,
          over: sum([categorySpending(month, category), -budget]),
        }))
        .filter((row) => row.over > 0),
    )
    .sort((a, b) => b.over - a.over);
  const label = (id: string) => categories[id]?.label ?? id;
  const renderBreakdown = (
    title: string,
    rows: [string, number][],
    getLabel = (key: string) => key,
  ) => (
    <section className="panel planning-panel">
      <h2>{title}</h2>
      {rows.length ? (
        <ul className="planning-milestones">
          {rows.map(([key, amount]) => (
            <li key={key}>
              <span>{getLabel(key)}</span>
              <strong>{currency(amount)}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p>No expense activity for this period.</p>
      )}
    </section>
  );

  return (
    <>
      <div className="finance-period-controls">
        <label className="finance-full-year"><input type="checkbox" checked={fullYear} onChange={event => setFullYear(event.target.checked)} /> Full year</label>
        {fullYear ? <label className="corner-year-picker">Year <select aria-label="Ledger year" value={year} disabled={loading} onChange={event => setYear(Number(event.target.value))}>
          {[...new Set([year, now.getFullYear(), ...years])].sort((a,b) => b-a).map(value => <option key={value}>{value}</option>)}
        </select></label> : <MonthPicker year={year} month={month} disabled={loading} onChange={(nextYear,nextMonth) => { setYear(nextYear); setMonth(nextMonth); }} />}
      </div>
      {loading ? (
        <p role="status">Loading ledger…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        ledger?.year === year && (
          <>
            <Metrics
              items={[
                ["Income", currency(income)],
                ["Net spending", currency(expenses)],
                ["Net cash flow", currency(net)],
                [
                  "Savings rate",
                  income > 0 ? `${((100 * net) / income).toFixed(1)}%` : "—",
                ],
              ]}
            />
            {mode === "cashFlow" && (
              <section className="panel planning-panel">
                <h2>Monthly cash flow · {year}</h2>
                <CashflowChart ledger={ledger} month={12} range="year" />
                <div className="planning-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Month</th>
                        <th>Income</th>
                        <th>Net spending</th>
                        <th>Net cash flow</th>
                      </tr>
                    </thead>
                    <tbody>
                      {months.map((month) => {
                        const stats = summarize(month);
                        return (
                          <tr key={month.number}>
                            <th scope="row">{MONTHS[month.number - 1]}</th>
                            <td>{currency(stats.income)}</td>
                            <td>{currency(stats.expense)}</td>
                            <td>{currency(stats.balance)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
            {mode === "reports" && (
              <div className="planning-goals">
                {renderBreakdown("Spending by category", categoryRows, label)}
                {renderBreakdown(
                  "Top expenses by description",
                  ranked(merchants).slice(0, 10),
                )}
              </div>
            )}
            {mode === "insights" && (
              <div className="planning-goals">
                <section className="panel planning-panel">
                  <h2>Spending trends</h2>
                  {previous && (
                    <p>
                      Net spending{" "}
                      {expenses === summarize(previous).expense
                        ? "was unchanged"
                        : `was ${currency(Math.abs(sum([expenses, -summarize(previous).expense])))} ${expenses > summarize(previous).expense ? "higher" : "lower"}`}{" "}
                      than {MONTHS[period - 2]}.
                    </p>
                  )}
                  {categoryRows[0]?.[1] > 0 ? (
                    <p>
                      Largest spending category was{" "}
                      <strong>{label(categoryRows[0][0])}</strong> at{" "}
                      {currency(categoryRows[0][1])}.
                    </p>
                  ) : (
                    <p>No categories had positive net spending this period.</p>
                  )}
                  <p>
                    {net < 0
                      ? `Spending exceeded income by ${currency(-net)}.`
                      : `${currency(net)} remained after spending.`}
                  </p>
                </section>
                <section className="panel planning-panel">
                  <h2>Categories over budget</h2>
                  {budgetPressure.length ? (
                    <ul className="planning-milestones">
                      {budgetPressure.slice(0, 8).map((row) => (
                        <li key={`${row.month}-${row.category}`}>
                          <span>
                            {label(row.category)} · {MONTHS[row.month - 1]}
                          </span>
                          <strong>{currency(row.over)} over</strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>
                      No budgeted categories exceeded their limits in this
                      period.
                    </p>
                  )}
                </section>
              </div>
            )}
          </>
        )
      )}
    </>
  );
}

export default function FinanceWorkspace({
  mode,
  profileId,
  profileName,
  mortgageProfile,
  liveMortgage,
  onBusyChange,
  ...ledgerProps
}: {
  mode: FinanceView;
  profileId: string;
  profileName: string;
  mortgageProfile: boolean;
  liveMortgage?: MortgageProjectionState | null;
  onBusyChange: (busy: boolean) => void;
  ledger: YearLedger | null;
  year: number;
  years: number[];
  month: number;
  setMonth: (month: number) => void;
  setYear: (year: number) => void;
  loading: boolean;
  error: string;
}) {
  const [plan, setPlan] = useState<Plan>();
  const today = localDay();
  const [mortgageView, setMortgageView] = useState<MortgageView | null>();
  const mortgage = resolveMortgageLiability(mortgageView, liveMortgage, profileId, ledgerProps.year, ledgerProps.month);
  const [mortgageError, setMortgageError] = useState("");
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editor, setEditor] = useState<FinanceEntry | "new" | null>(null);
  const [removing, setRemoving] = useState<string>();
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    return localDay(date);
  });
  const types: FinanceEntryType[] =
    mode === "investments"
      ? ["INVESTMENT"]
      : mode === "netWorth"
        ? ["ASSET", "LIABILITY"]
        : ["PAYCHECK", "BILL"];
  const usesPlan =
    mode === "investments" || mode === "netWorth" || mode === "paychecks";
  const needsMortgage = mode === "netWorth" && mortgageProfile;
  useEffect(() => {
    if (!usesPlan) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api
      .planning(profileId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setPlan(data);
        if (data.finance?.forecastStart && data.finance.forecastEnd) {
          setStart(data.finance.forecastStart);
          setEnd(data.finance.forecastEnd);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    if (needsMortgage) {
      setMortgageView(undefined);
      setMortgageError("");
      api
        .mortgage(profileId, controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) setMortgageView(data);
        })
        .catch((error) => {
          if (!controller.signal.aborted) setMortgageError(errorMessage(error));
        });
    }
    return () => controller.abort();
  }, [profileId, usesPlan, needsMortgage, version]);

  const finance = plan?.finance ?? emptyFinance;
  const entries = finance.entries.filter((entry) => types.includes(entry.type));
  const byType = (type: FinanceEntryType) =>
    finance.entries.filter((entry) => entry.type === type);
  const valueOf = (type: FinanceEntryType) =>
    sum(byType(type).map((entry) => entry.amount));
  const knownCost = byType("INVESTMENT").filter((entry) => entry.cost !== null);
  const costBasis = sum(knownCost.map((entry) => entry.cost!));
  const gains = sum(
    knownCost.map((entry) => sum([entry.amount, -entry.cost!])),
  );
  const workspace = plan?.workspace;
  const balances = workspace
    ? workspace.accounts
        .filter((account) => !account.archived)
        .map((account) => accountBalance(account, workspace))
    : [];
  const accountAssets = sum(balances.filter((value) => value > 0));
  const accountLiabilities = sum(
    balances.filter((value) => value < 0).map((value) => -value),
  );
  const assets = sum([valueOf("ASSET"), valueOf("INVESTMENT"), accountAssets]);
  const debtTotal = sum(plan?.debts.map((debt) => debt.balance) ?? []);
  const liabilities = sum([
    valueOf("LIABILITY"),
    accountLiabilities,
    debtTotal,
    mortgage?.balance ?? 0,
  ]);
  const validWindow = Boolean(start && end && start <= end);
  const needsOpeningBalance = Boolean(
    finance.forecastStart && start !== finance.forecastStart,
  );
  const projection = paycheckProjection(
    entries,
    start,
    end,
    finance.openingBalance,
  );

  async function save(patch: Partial<FinancePlan>, afterSave?: () => void) {
    if (!plan || loading || saving) return;
    setError("");
    setSaving(true);
    onBusyChange(true);
    try {
      setPlan(
        await api.savePlanning(profileId, {
          ...plan,
          finance: { ...finance, ...patch },
        }),
      );
      afterSave?.();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSaving(false);
      onBusyChange(false);
    }
  }
  function saveOpening(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!validWindow) return;
    void save({
      openingBalance: Number(form.get("opening")),
      forecastStart: start,
      forecastEnd: end,
    });
  }

  return (
    <section className={`planning-page ${mode === "investments" ? "investment-studio" : mode === "netWorth" ? "net-worth-studio" : mode === "paychecks" ? "paycheck-studio" : ""}`} aria-label={FINANCE_VIEWS[mode]}>
      <header className="page-heading illustrated-page-heading">
        <div>
          <span className="overline">{profileName} workspace</span>
          <h1>{FINANCE_VIEWS[mode]}</h1>
          {mode === "investments" && <p>Your future, one investment at a time.</p>}
        </div>
        <PageIllustration page={mode} />
        {usesPlan && plan && (
          <button
            type="button"
            className="primary-button"
            disabled={loading || saving}
            onClick={() => setEditor("new")}
          >
            {mode === "investments" ? "Add investment" : "Add entry"}
          </button>
        )}
      </header>
      <div
        className="planning-content"
        aria-busy={usesPlan ? loading || saving : ledgerProps.loading}
      >
        {!usesPlan && <LedgerViews mode={mode} {...ledgerProps} />}
        {usesPlan && (
          <>
            {(error || mortgageError) && (
              <div className="form-error" role="alert">
                {error || mortgageError}{" "}
                <button
                  type="button"
                  className="secondary-button"
                  disabled={loading || saving}
                  onClick={() => setVersion((value) => value + 1)}
                >
                  Reload data
                </button>
              </div>
            )}
            {loading ? (
              <p role="status">Loading profile data…</p>
            ) : (
              plan && (
                <div className="planning-content" inert={saving}>
                  {mode === "investments" && (
                    <>
                      <Metrics
                        artwork={["portfolio", "cost", "performance"]}
                        items={[
                          ["Portfolio value", currency(valueOf("INVESTMENT"))],
                          [
                            "Recorded cost basis",
                            knownCost.length ? currency(costBasis) : "—",
                          ],
                          [
                            "Unrealized gain / loss",
                            knownCost.length ? currency(gains) : "—",
                          ],
                        ]}
                      />
                      <p className="planning-note">
                        Update values manually. Gain or loss covers only entries
                        with a cost basis.
                      </p>
                    </>
                  )}
                  {mode === "netWorth" && (
                    <>
                      {needsMortgage && <div className="finance-projection-month">
                        <span>Mortgage projection month</span>
                        <MonthPicker year={ledgerProps.year} month={ledgerProps.month}
                          onChange={(year, month) => { ledgerProps.setYear(year); ledgerProps.setMonth(month); }} />
                      </div>}
                      <Metrics
                        artPrefix="networth" artwork={["assets", "liabilities", "net"]}
                        items={[
                          ["Total assets", currency(assets)],
                          [
                            "Total liabilities",
                            needsMortgage && mortgage === undefined
                              ? "—"
                              : currency(liabilities),
                          ],
                          [
                            "Net worth",
                            needsMortgage && mortgage === undefined
                              ? "—"
                              : currency(sum([assets, -liabilities])),
                          ],
                        ]}
                      />
                      <section className="panel planning-panel net-worth-card">
                        <header className="snapshot-card-header"><div><span className="snapshot-eyebrow">The full picture</span><h2>Included balances</h2></div><span className="snapshot-art-stage"><img src="/illustrations/networth-included.png" alt="" width="140" height="140" /></span></header>
                        <ul className="planning-milestones">
                          <li>
                            <span>Investments</span>
                            <strong>{currency(valueOf("INVESTMENT"))}</strong>
                          </li>
                          <li>
                            <span>Active account assets / liabilities</span>
                            <strong>
                              {currency(accountAssets)} /{" "}
                              {currency(accountLiabilities)}
                            </strong>
                          </li>
                          <li>
                            <span>Debt planner balances</span>
                            <strong>{currency(debtTotal)}</strong>
                          </li>
                          {mortgage && (
                            <li>
                              <span>
                                Mortgage {mortgage.projected ? "projected" : "statement"} balance ·{" "}
                                {dateLabel(mortgage.balanceDate)}
                              </span>
                              <strong>{currency(mortgage.balance)}</strong>
                            </li>
                          )}
                        </ul>
                        {liveMortgage?.profileId === profileId && liveMortgage.unsaved && (
                          <p role="status">{liveMortgage.pending ? "Updating mortgage balance…" : "Includes unsaved mortgage changes. Save in Mortgage to keep them."}</p>
                        )}
                        <p>
                          Add cash, property, and other balances here. Enter
                          each balance once across Accounts, Investments, Debt
                          planner, Mortgage planner, and this view. Include
                          savings in the account balance where you hold them.
                        </p>
                      </section>
                    </>
                  )}
                  {mode === "paychecks" && (
                    <section className="panel planning-panel paycheck-card">
                      <header className="snapshot-card-header"><div><span className="snapshot-eyebrow">Look ahead</span><h2>Balance forecast</h2></div><span className="snapshot-art-stage"><img src="/illustrations/paycheck-forecast.png" alt="" width="140" height="140" /></span></header>
                      <div className="planning-actions">
                        <Field label="Forecast start">
                          <input
                            type="date"
                            value={start}
                            onChange={(e) => setStart(e.target.value)}
                          />
                        </Field>
                        <Field label="Forecast end">
                          <input
                            type="date"
                            value={end}
                            onChange={(e) => setEnd(e.target.value)}
                          />
                        </Field>
                      </div>
                      <form
                        className="planning-extra"
                        key={`${start}:${finance.openingBalance}`}
                        onSubmit={saveOpening}
                      >
                        <Field label="Balance at start of selected period">
                          <Amount
                            name="opening"
                            min={-100000000}
                            value={
                              needsOpeningBalance
                                ? null
                                : finance.openingBalance
                            }
                          />
                        </Field>
                        <button
                          className="secondary-button"
                          disabled={!validWindow}
                        >
                          Save forecast settings
                        </button>
                      </form>
                      <p>
                        Use the account balance before the first entry in the
                        selected period. Add expected paychecks and bills below.
                        Bills are counted before paychecks on the same day.
                      </p>
                      {needsOpeningBalance && validWindow ? (
                        <p role="status">
                          Enter and save the starting balance for this start
                          date.
                        </p>
                      ) : validWindow ? (
                        <>
                          <Metrics
                            artPrefix="paycheck" artwork={["bills", "low", "ending"]}
                            items={[
                              [
                                "Bills before first payday",
                                currency(projection.billsBeforePayday),
                              ],
                              [
                                "Lowest projected balance",
                                currency(projection.lowest),
                              ],
                              [
                                "Projected ending balance",
                                currency(projection.closing),
                              ],
                            ]}
                          />
                          {projection.lowest < 0 && (
                            <p role="status" className="finance-warning">
                              Projected balance falls below zero in this period.
                            </p>
                          )}
                          {projection.rows.length > 0 && (
                            <div className="planning-scroll">
                              <table>
                                <thead>
                                  <tr>
                                    <th>Date</th>
                                    <th>Entry</th>
                                    <th>Amount</th>
                                    <th>Balance after</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {projection.rows.map((row) => (
                                    <tr key={row.id}>
                                      <td>{dateLabel(row.date!)}</td>
                                      <th scope="row">{row.name}</th>
                                      <td>
                                        {currency(
                                          row.type === "PAYCHECK"
                                            ? row.amount
                                            : -row.amount,
                                        )}
                                      </td>
                                      <td>{currency(row.balance)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </>
                      ) : (
                        <p role="status">
                          Choose a start date on or before the end date.
                        </p>
                      )}
                    </section>
                  )}
                  <section className={`panel planning-panel ${mode === "investments" ? "investment-holdings" : mode === "netWorth" ? "net-worth-card" : mode === "paychecks" ? "paycheck-card" : ""}`}>
                    {mode === "investments" && <header className="snapshot-card-header"><div><span className="snapshot-eyebrow">Build your future</span><h2>Holdings and accounts</h2><p>Add what you own. Watch your picture take shape.</p></div><span className="snapshot-art-stage"><img src="/illustrations/investment-holdings.png" alt="" width="140" height="140" /></span></header>}
                    {mode === "netWorth" && <header className="snapshot-card-header"><div><span className="snapshot-eyebrow">Complete your picture</span><h2>Other assets and liabilities</h2></div><span className="snapshot-art-stage"><img src="/illustrations/networth-other.png" alt="" width="140" height="140" /></span></header>}
                    {mode === "paychecks" && <header className="snapshot-card-header"><div><span className="snapshot-eyebrow">Your money calendar</span><h2>Scheduled income and bills</h2></div><span className="snapshot-art-stage"><img src="/illustrations/paycheck-schedule.png" alt="" width="140" height="140" /></span></header>}
                    {editor && (
                      <EntryForm
                        key={editor === "new" ? "new" : editor.id}
                        entry={editor}
                        types={types}
                        close={() => setEditor(null)}
                        save={(entry) => {
                          const updated =
                            editor === "new"
                              ? [...finance.entries, entry]
                              : finance.entries.map((item) =>
                                  item.id === entry.id ? entry : item,
                                );
                          void save({ entries: updated }, () =>
                            setEditor(null),
                          );
                        }}
                      />
                    )}
                    {entries.length === 0 && !editor && (
                      <p>
                        {mode === "investments"
                          ? "Add an investment account or holding to start tracking its value."
                          : mode === "netWorth"
                            ? "Add balances for your cash, property, and other assets or liabilities."
                            : "Add an expected paycheck or bill to start your forecast."}
                      </p>
                    )}
                    {entries.length > 0 && (
                      <div className="planning-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Name</th>
                              {mode !== "investments" && <th>Type</th>}
                              {mode === "paychecks" && <th>Date</th>}
                              <th>
                                {mode === "investments"
                                  ? "Current value"
                                  : "Amount"}
                              </th>
                              {mode === "investments" && <th>Gain / loss</th>}
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {[...entries]
                              .sort((a, b) =>
                                (a.date ?? "").localeCompare(b.date ?? ""),
                              )
                              .map((entry) => (
                                <tr key={entry.id}>
                                  <th scope="row">{entry.name}</th>
                                  {mode !== "investments" && (
                                    <td>{labels[entry.type]}</td>
                                  )}
                                  {mode === "paychecks" && (
                                    <td>{dateLabel(entry.date!)}</td>
                                  )}
                                  <td>{currency(entry.amount)}</td>
                                  {mode === "investments" && (
                                    <td>
                                      {entry.cost === null
                                        ? "—"
                                        : currency(
                                            sum([entry.amount, -entry.cost]),
                                          )}
                                    </td>
                                  )}
                                  <td>
                                    <div className="planning-actions">
                                      {removing === entry.id ? (
                                        <>
                                          <button
                                            type="button"
                                            className="secondary-button"
                                            onClick={() =>
                                              setRemoving(undefined)
                                            }
                                          >
                                            Cancel
                                          </button>
                                          <button
                                            type="button"
                                            className="secondary-button"
                                            onClick={() =>
                                              void save(
                                                {
                                                  entries:
                                                    finance.entries.filter(
                                                      (item) =>
                                                        item.id !== entry.id,
                                                    ),
                                                },
                                                () => {
                                                  if (
                                                    editor !== "new" &&
                                                    editor?.id === entry.id
                                                  )
                                                    setEditor(null);
                                                  setRemoving(undefined);
                                                },
                                              )
                                            }
                                          >
                                            Confirm remove
                                          </button>
                                        </>
                                      ) : (
                                        <>
                                          <button
                                            type="button"
                                            className="secondary-button"
                                            aria-label={`Edit ${entry.name}`}
                                            onClick={() => setEditor(entry)}
                                          >
                                            Edit
                                          </button>
                                          <button
                                            type="button"
                                            className="secondary-button"
                                            aria-label={`Remove ${entry.name}`}
                                            onClick={() =>
                                              setRemoving(entry.id)
                                            }
                                          >
                                            Remove
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                </div>
              )
            )}
          </>
        )}
      </div>
    </section>
  );
}
