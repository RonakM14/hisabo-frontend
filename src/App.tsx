import { apiFetch, logout, session } from "./session";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { FormEvent, ReactNode } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  BarChart3,
  Building2,
  House,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  FileSpreadsheet,
  LayoutDashboard,
  LoaderCircle,
  Moon,
  Sun,
  Pencil,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { api, ApiError } from "./api";
import {
  ACCOUNT,
  categoryMap,
  cents,
  DEFAULT_BUDGET_CATEGORIES,
  visibleBudgetCategories,
  dailySpending,
  filterTransactions,
  isRefund,
  MONTHS,
  money,
  sum,
  summarize,
} from "./data";
import type {
  Account,
  BudgetCategory,
  Category,
  ExpenseCategory,
  MonthLedger,
  Profile,
  Transaction,
  TransactionDraft,
  TransactionType,
  YearLedger,
} from "./types";

import ProfileManager, { profileInitials } from "./ProfileManager";
import MortgageWorkspace from "./MortgageWorkspace";
import type { MortgageProjectionState } from "./mortgage";
import OverviewVisuals from "./OverviewVisuals";
import MonthPicker from "./MonthPicker";
import PageIllustration from "./PageIllustration";
import PlanningWorkspace from "./PlanningWorkspace";
import { AccountsWorkspace, MonthlyBudgetExtras, OverviewExtras, CategoryPlanBadge } from "./WorkspaceExtras";
import FinanceWorkspace, { isFinanceView } from "./FinanceWorkspace";
import type { FinanceView } from "./FinanceWorkspace";
import { pathToView, viewToPath } from "./routes";
import CategoryManager from "./CategoryManager";
import MerchantEditor from "./MerchantEditor";
import { knownMerchants, loadMerchantSettings, merchantResolver } from "./merchants";
import { useTheme } from "./theme";


import { AnimatePresence, motion } from "motion/react";
import {
  AnimatedNumber,
  easeOut,
  navSpring,
  riseIn,
  staggerGroup,
} from "./motion";
const primaryNavigation = [
  { id: "overview", label: "Overview", mobileLabel: "Overview", icon: LayoutDashboard },
  { id: "budgets", label: "Budget", mobileLabel: "Budget", icon: Wallet },
  { id: "transactions", label: "Transactions", mobileLabel: "Activity", icon: ArrowRight },
  { id: "accounts", label: "Accounts", mobileLabel: "Accounts", icon: Building2 },
  { id: "goals", label: "Goals & debt", mobileLabel: "Goals & debt", icon: Target },
  { id: "mortgage", label: "Mortgage", mobileLabel: "Mortgage", icon: House },
] as const;
function pushPath(path: string) {
  if (path !== window.location.pathname) window.history.pushState(null, "", path);
}



const today = new Date();
type DialogState =
  | { kind: "transaction"; transaction?: Transaction }
  | { kind: "budgets" }
  | { kind: "categories" }
  | { kind: "delete"; transaction: Transaction }
  | null;

function Modal({
  title,
  subtitle,
  onClose,
  busy,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  busy: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal-shell"
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <motion.div
        className="modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.2 } }}
        transition={{ duration: 0.3 }}
        onClick={() => {
          if (!busy) onClose();
        }}
      />
      <motion.div
        className="modal-card"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{
          opacity: 0,
          y: 12,
          scale: 0.98,
          transition: { duration: 0.18, ease: "easeIn" },
        }}
        transition={{ duration: 0.38, ease: easeOut }}
      >
        <header className="dialog-heading">
          <div>
            <span className="overline">HISABO WORKSPACE</span>
            <h2 id="dialog-title">{title}</h2>
            <p>{subtitle}</p>
          </div>
          <button
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
            disabled={busy}
          >
            <X size={20} />
          </button>
        </header>
        {children}
      </motion.div>
    </dialog>
  );
}

function TransactionForm({
  categories,
  transaction,
  year,
  month,
  busy,
  error,
  onSave,
  onClose,
}: {
  categories: BudgetCategory[];
  transaction?: Transaction;
  year: number;
  month: number;
  busy: boolean;
  error: string;
  onSave: (draft: TransactionDraft, id?: string) => void;
  onClose: () => void;
}) {
  const CATEGORY = categoryMap(categories);
  const active = categories.filter((c) => c.active);
  const [amount, setAmount] = useState(String(transaction?.amount ?? ""));
  const [description, setDescription] = useState(transaction?.description ?? "");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  useEffect(() => {
    if (description.trim().length < 2) { setSuggestions([]); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void api.merchants(description.trim(), controller.signal).then(rows => {
        if (!controller.signal.aborted) setSuggestions([...new Set(rows.slice(0, 12).map(row => row.name))]);
      }).catch(() => { if (!controller.signal.aborted) setSuggestions([]); });
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [description]);
  const [type, setType] = useState<TransactionType>(
    transaction?.type || (active.length ? "EXPENSE" : "INCOME"),
  );
  const [category, setCategory] = useState<Category>(
    transaction?.category || active[0]?.id || "SALARY",
  );
  const day =
    year === today.getFullYear() && month === today.getMonth() + 1
      ? today.getDate()
      : 1;
  const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (Number(f.get("amount")) === 0) {
      const field = e.currentTarget.elements.namedItem(
        "amount",
      ) as HTMLInputElement;
      field.setCustomValidity(
        "Enter a non-zero amount. Use a negative expense for a refund.",
      );
      field.reportValidity();
      return;
    }
    onSave(
      {
        type,
        description: description.trim(),
        notes: String(f.get("notes")).trim(),
        tags: String(f.get("tags")).trim(),
        reviewed: transaction?.reviewed ?? false,
        amount: Number(f.get("amount")),
        category,
        account: f.get("account") as Account,
        date: String(f.get("date")),
      },
      transaction?.id,
    );
  }
  return (
    <form onSubmit={submit}>
      <div className="type-switch" aria-label="Transaction type">
        {(["EXPENSE", "INCOME"] as const).map((v) => (
          <button
            type="button"
            key={v}
            className={type === v ? "selected" : ""}
            onClick={() => {
              setType(v);
              setCategory(
                v === "EXPENSE"
                  ? active[0]?.id || transaction?.category || ""
                  : "SALARY",
              );
            }}
            disabled={
              busy ||
              (v === "EXPENSE" &&
                !active.length &&
                transaction?.type !== "EXPENSE")
            }
          >
            {v === "EXPENSE" ? (
              <ArrowUpRight size={16} />
            ) : (
              <ArrowDownLeft size={16} />
            )}{" "}
            {v === "EXPENSE" ? "Expense" : "Income"}
          </button>
        ))}
      </div>
      <label className="field">
        Description
        <input
          autoFocus
          name="description"
          list={type === "EXPENSE" ? "merchant-suggestions" : undefined}
          value={description}
          onChange={event => setDescription(event.target.value)}
          required
          maxLength={120}
          placeholder="What was this transaction for?"
          disabled={busy}
        />
      </label>
      <div className="form-grid">
        <label className="field">
          Amount (USD)
          <input
            name="amount"
            type="number"
            min={type === "EXPENSE" ? "-10000000" : "0.01"}
            max="10000000"
            step="0.01"
            inputMode={type === "EXPENSE" ? "text" : "decimal"}
            required
            value={amount}
            onChange={(e) => {
              e.currentTarget.setCustomValidity("");
              setAmount(e.target.value);
            }}
            aria-describedby={
              type === "EXPENSE" ? "refund-amount-hint" : undefined
            }
            placeholder="0.00"
            disabled={busy}
          />
        </label>
        <label className="field">
          Date
          <input
            name="date"
            type="date"
            required
            min={`${year}-01-01`}
            max={`${year}-12-31`}
            defaultValue={transaction?.date || date}
            disabled={busy}
          />
        </label>
      </div>
      {type === "EXPENSE" && (
        <p
          id="refund-amount-hint"
          className={`transaction-refund-hint ${Number(amount) < 0 ? "is-refund" : ""}`}
        >
          {Number(amount) < 0
            ? `Refund · ${money(Math.abs(Number(amount)), 2)} will reduce ${CATEGORY[category]?.label ?? "this category"} spending.`
            : "Enter a negative amount for a refund to this category."}
        </p>
      )}
      <div className="form-grid">
        <label className="field">
          Category
          <select
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            disabled={busy}
          >
            {(type === "EXPENSE"
              ? categories
                  .filter((c) => c.active || c.id === transaction?.category)
                  .map((c) => ({
                    ...c,
                    label: c.label + (c.active ? "" : " (removed)"),
                  }))
              : ["SALARY", "FREELANCE", "OTHER_INCOME"].map((id) => ({
                  id,
                  ...CATEGORY[id],
                }))
            ).map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Account
          <select
            name="account"
            defaultValue={transaction?.account || "CHECKING"}
            disabled={busy}
          >
            {Object.entries(ACCOUNT).map(([key, value]) => (
              <option value={key} key={key}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>
      <datalist id="merchant-suggestions">{suggestions.map(name => <option key={name} value={name} />)}</datalist>
      <details className="transaction-details" open={!!(transaction?.notes || transaction?.tags) || undefined}>
        <summary>Notes and tags</summary>
        <div className="planning-fields">
          <label className="field">Notes<textarea name="notes" maxLength={1000} defaultValue={transaction?.notes} /></label>
          <label className="field">Tags<input name="tags" maxLength={200} placeholder="Comma-separated tags" defaultValue={transaction?.tags} /></label>
        </div>
      </details>
      {error && (
        <p className="form-error" role="alert">
          <CircleAlert size={17} />
          {error}
        </p>
      )}
      <div className="form-save-note">
        <ShieldCheck size={16} />
        Saved to your {year} ledger.
      </div>
      <div className="dialog-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={onClose}
          disabled={busy}
        >
          Cancel
        </button>
        <button className="primary-button" disabled={busy}>
          {busy ? (
            <LoaderCircle className="spin" size={17} />
          ) : (
            <Check size={17} />
          )}{" "}
          {transaction ? "Save changes" : "Add transaction"}
        </button>
      </div>
    </form>
  );
}

function BudgetForm({
  categories,
  month,
  busy,
  error,
  onClose,
  onSave,
}: {
  categories: BudgetCategory[];
  month: MonthLedger;
  busy: boolean;
  error: string;
  onClose: () => void;
  onSave: (budgets: Record<ExpenseCategory, number>) => void;
}) {
  const CATEGORY = categoryMap(categories);
  const editable = visibleBudgetCategories(categories, month);
  const [budgets, setBudgets] = useState<Record<ExpenseCategory, string>>(
    Object.fromEntries(
      editable.map(({ id: c }) => [c, String(month.budgets[c] ?? 0)]),
    ) as Record<ExpenseCategory, string>,
  );
  const preview = summarize({
    ...month,
    budgets: Object.fromEntries(
      Object.entries(budgets).map(([id, value]) => [id, Number(value) || 0]),
    ),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(
          Object.fromEntries(
            editable.map(({ id: c }) => [c, Number(budgets[c])]),
          ) as Record<ExpenseCategory, number>,
        );
      }}
    >
      <div className="budget-fields">
        {editable.map(({ id: c }) => (
          <label key={c}>
            <span>
              <i style={{ background: CATEGORY[c].color }} />
              {CATEGORY[c].label}
              {!categories.find((item) => item.id === c)?.active &&
                " (removed)"}
            </span>
            <div className="currency-input">
              <span>$</span>
              <input
                aria-label={`${CATEGORY[c].label} budget`}
                required
                type="number"
                min="0"
                max="10000000"
                step="0.01"
                value={budgets[c]}
                onChange={(e) =>
                  setBudgets({ ...budgets, [c]: e.target.value })
                }
                disabled={busy}
              />
            </div>
          </label>
        ))}
      </div>
      <div className="budget-total">
        <span>Total monthly allocation</span>
        <strong>{money(sum(Object.values(budgets).map(Number)), 2)}</strong>
      </div>
      <div className="budget-savings-preview">
        <span>
          <PiggyBank size={17} />
          Projected savings <small>Income minus planned category budgets</small>
        </span>
        <strong>{money(preview.savings, 2)}</strong>
      </div>
      <div className={`budget-savings-preview ${preview.balance < 0 ? "is-shortfall" : ""}`}>
        <span>
          <PiggyBank size={17} />
          Actual savings <small>Net cash flow: income minus recorded expenses</small>
        </span>
        <strong>{money(preview.balance, 2)}</strong>
      </div>
      {preview.budgetShortfall > 0 && (
        <p className="budget-plan-warning">
          Your budget is {money(preview.budgetShortfall, 2)} above this month's
          recorded income.
        </p>
      )}
      <p className="budget-repeat-note">
        This plan repeats in the following months until you set a different
        budget. Months with their own plan stay unchanged.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={onClose}
          disabled={busy}
        >
          Cancel
        </button>
        <button className="primary-button" disabled={busy}>
          {busy ? (
            <LoaderCircle size={17} className="spin" />
          ) : (
            <Check size={17} />
          )}
          Save budgets
        </button>
      </div>
    </form>
  );
}

function SpendingCalendar({
  month,
  year,
}: {
  month: MonthLedger;
  year: number;
}) {
  const daily = dailySpending(month, year),
    start = new Date(year, month.number - 1, 1).getDay(),
    max = Math.max(...daily.map(Math.abs), 1),
    elapsed =
      year < today.getFullYear() ||
      (year === today.getFullYear() && month.number < today.getMonth() + 1)
        ? daily.length
        : year === today.getFullYear() && month.number === today.getMonth() + 1
          ? today.getDate()
          : 0,
    activeDays = daily.slice(0, elapsed).filter((n) => n > 0).length;
  return (
    <motion.section className="panel calendar-panel" variants={riseIn}>
      <div className="panel-heading">
        <div>
          <h2>Spending calendar</h2>
          <p>Daily spending at a glance</p>
        </div>
        <span className="quiet-badge">
          <CalendarDays size={14} />
          {MONTHS[month.number - 1].slice(0, 3)}
        </span>
      </div>
      <div className="calendar-weekdays">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="calendar-grid">
        {Array.from({ length: start }, (_, i) => (
          <span key={`blank-${i}`} className="calendar-empty" />
        ))}
        {daily.map((amount, i) => {
          const intensity = amount
            ? Math.max(0.12, Math.sqrt(Math.abs(amount) / max))
            : 0;
          const entries = month.transactions.filter(
            (t) => t.type === "EXPENSE" && Number(t.date.slice(8)) === i + 1,
          ).length;
          const description =
            amount < 0
              ? `${money(-amount, 2)} net refund`
              : `${money(amount, 2)} net spent`;
          const isToday =
            year === today.getFullYear() &&
            month.number === today.getMonth() + 1 &&
            i + 1 === today.getDate();
          return (
            <div
              className={`calendar-day ${intensity > 0.65 ? "dark-day" : ""} ${isToday ? "today" : ""}`}
              key={i}
              tabIndex={0}
              aria-label={`${MONTHS[month.number - 1]} ${i + 1}, ${description}`}
              style={{
                background: amount
                  ? `rgba(${amount < 0 ? "20,130,108" : "22,125,99"},${intensity})`
                  : "var(--surface-muted, #f5f7fb)",
              }}
            >
              <span>{i + 1}</span>
              {amount !== 0 && (
                <small>
                  {Math.abs(amount) >= 1000
                    ? `${(amount / 1000).toFixed(1)}k`
                    : Math.round(amount)}
                </small>
              )}
              {entries > 0 && (
                <span className="calendar-tip" aria-hidden="true">
                  {entries} {entries === 1 ? "entry" : "entries"},{" "}
                  {money(Math.abs(amount), 2)}
                  {amount < 0 ? " refunded" : ""}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="calendar-footer">
        <span>
          <strong>{activeDays}</strong> spending days,{" "}
          <strong>{elapsed - activeDays}</strong> no-spend days
        </span>
        <div className="heat-legend">
          <span>Less</span>
          {[0.08, 0.25, 0.5, 0.75, 1].map((v) => (
            <i key={v} style={{ background: `rgba(22,125,99,${v})` }} />
          ))}
          <span>More</span>
        </div>
      </div>
    </motion.section>
  );
}

function Transactions({
  profileId,
  categories,
  month,
  year,
  onAdd,
  onEdit,
  onDelete,
}: {
  profileId: string;
  categories: BudgetCategory[];
  month: MonthLedger;
  year: number;
  busy: boolean;
  quickError: string;
  onAdd: () => void;
  onQuickAdd: (draft: TransactionDraft) => Promise<boolean>;
  onEdit: (t: Transaction) => void;
  onDelete: (t: Transaction) => void;
  deleted: Transaction[];
  onRestore: (transaction: Transaction) => void;
}) {
  const [categoryLens, setCategoryLens] = useState("all");
  useEffect(() => setCategoryLens("all"), [month.number, year]);
  const [merchants, setMerchants] = useState(() => loadMerchantSettings(profileId));
  const [catalog, setCatalog] = useState(knownMerchants);
  const [merchantBusy, setMerchantBusy] = useState(false);
  const resolveMerchant = useMemo(() => merchantResolver(catalog), [catalog]);
  useEffect(() => {
    const controller = new AbortController();
    void api.merchants("", controller.signal).then(rows => {
      if (!controller.signal.aborted) setCatalog(rows);
    }).catch(() => { /* Keep bundled recognition available on older backends. */ });
    void api.merchantSettings(profileId, controller.signal).then(async saved => {
      if (controller.signal.aborted) return;
      const legacy = loadMerchantSettings(profileId);
      if (saved.revision === 0 && (legacy.custom.length || Object.keys(legacy.aliases).length || Object.keys(legacy.transactions).length)) {
        try { saved = await api.saveMerchantSettings(profileId, legacy); }
        catch { return; }
      }
      if (!controller.signal.aborted) setMerchants(saved);
    }).catch(() => { /* Existing local preferences remain readable. */ });
    return () => controller.abort();
  }, [profileId]);
  const [merchantTransaction, setMerchantTransaction] = useState<Transaction | null>(null);
  const CATEGORY = categoryMap(categories);
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("ALL"),
    [sort, setSort] = useState<"newest" | "oldest" | "amount">("newest"),
    [page, setPage] = useState(1);
  const deferredQuery = useDeferredValue(query);
  const rows = useMemo(
    () =>
      filterTransactions(
        month.transactions,
        deferredQuery,
        filter,
        sort,
        categories,
        (transaction) => resolveMerchant(transaction, merchants)?.name,
      ).filter(transaction => (categoryLens === "all" || transaction.category === categoryLens)),
    [month, deferredQuery, filter, sort, categories, merchants, resolveMerchant, categoryLens],
  );
  useEffect(() => setPage(1), [query, filter, sort, month.number, year, categoryLens]);
  const PAGE = 10;
  const lensCategories = [...new Set(month.transactions.map(t => t.category))].map(id => ({ id, label: CATEGORY[id]?.label ?? id, count: month.transactions.filter(t => t.category === id).length })).sort((a,b) => b.count-a.count);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE)),
    current = Math.min(page, pages),
    visible = rows.slice((current - 1) * PAGE, current * PAGE);
  const groups = visible.reduce<{ date: string; rows: Transaction[] }[]>(
    (list, t) => {
      const last = list[list.length - 1];
      if (last && last.date === t.date) last.rows.push(t);
      else list.push({ date: t.date, rows: [t] });
      return list;
    },
    [],
  );
  return (
    <motion.section
      className={`panel transactions-panel transaction-studio glass-stream stream-clean category-studio restored-category-studio`}
      id="transactions"
      variants={riseIn}
    >
      <div className="category-studio-lenses" role="group" aria-label="Filter by category">
        <button type="button" aria-pressed={categoryLens === "all"} onClick={()=>setCategoryLens("all")}><img src="/illustrations/snapshot-recent.png" alt="" width="44" height="44" /><span>All activity<small>{month.transactions.length} entries</small></span></button>
        {lensCategories.slice(0,3).map(c=><button type="button" key={c.id} aria-pressed={categoryLens===c.id} onClick={()=>setCategoryLens(c.id)}><CategoryPlanBadge name={c.label} /><span>{c.label}<small>{c.count} entries</small></span></button>)}
      </div>
      <div className="transaction-toolbar">
        <select aria-label="Transaction type" value={filter} onChange={event=>setFilter(event.target.value)}><option value="ALL">All activity</option><option value="EXPENSE">Expenses</option><option value="INCOME">Income</option></select>
        <select aria-label="Transaction category" value={categoryLens} onChange={event=>setCategoryLens(event.target.value)}><option value="all">All categories</option>{lensCategories.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select>
        <div className="table-tools">
          <label className="search-input">
            <Search size={16} />
            <input
              aria-label="Search transactions"
              placeholder="Search transactions…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button aria-label="Clear search" onClick={() => setQuery("")}>
                <X size={14} />
              </button>
            )}
          </label>
          <label className="sort-select">
            <SlidersHorizontal size={15} />
            <select
              aria-label="Sort transactions"
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="amount">Amount</option>
            </select>
          </label>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th className="stream-date-heading">Date</th><th>Transaction</th>
              <th>Category</th>
              <th>Account</th>
              <th className="text-right">Amount</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <motion.tbody
            key={`${year}-${month.number}-${current}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
          >
            {groups.flatMap((group) => group.rows.map((t, rowIndex) => {
              const merchant = resolveMerchant(t, merchants);
              return (
              <tr key={t.id} className={`transaction-studio-row `}>
                <td className={`stream-date-cell ${rowIndex === 0 ? "stream-date-start" : ""}`}>
                  <span className="studio-date-stamp">
                    <small>{new Date(`${group.date}T12:00:00`).toLocaleDateString("en-US", { month: "short" })}</small>
                    <strong>{new Date(`${group.date}T12:00:00`).getDate()}</strong>

                  </span>
                </td>
                <td>
                  <div className="merchant">
                    <button
                      type="button"
                      className="merchant-icon merchant-match-button"
                      title="Change merchant"
                      aria-label={`Change merchant for ${t.description}`}
                      onClick={() => setMerchantTransaction(t)}
                      style={{
                        background: `${CATEGORY[t.category].color}12`,
                        color: CATEGORY[t.category].color,
                      }}
                    >
                      {t.type === "INCOME" ? (
                        <ArrowDownLeft size={20} />
                      ) : (
                        (merchant?.name || t.description).slice(0, 1).toUpperCase()
                      )}
                      {merchant?.logo && <img key={merchant.logo} src={merchant.logo} alt="" onError={event => { event.currentTarget.style.display = "none"; }} />}
                    </button>
                    <div>
                      <strong>{merchant?.name ?? t.description}</strong>
                      <span className="stream-row-context">{CATEGORY[t.category].label} · {ACCOUNT[t.account]}{isRefund(t) ? " · Refund" : ""}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="category-tag">
                    <i style={{ background: CATEGORY[t.category].color }} />
                    {CATEGORY[t.category].label}
                  </span>
                </td>
                <td>
                  <span className="account-name">{ACCOUNT[t.account]}</span>
                </td>
                <td
                  className={`amount-cell ${t.type === "INCOME" || isRefund(t) ? "income-amount" : ""}`}
                >
                  {t.type === "INCOME" || isRefund(t) ? "+" : "−"}
                  {money(Math.abs(t.amount), 2)}
                </td>
                <td>
                  <div className="row-actions">
                    <button
                      className="icon-button"
                      aria-label={`Edit ${t.description}`}
                      onClick={() => onEdit(t)}
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      className="icon-button delete-action"
                      aria-label={`Delete ${t.description}`}
                      onClick={() => onDelete(t)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
              ); }))}
          </motion.tbody>
        </table>
        {!rows.length && (
          <div className="empty-state">
            <Search size={28} />
            <h3>
              {month.transactions.length
                ? "No matching transactions"
                : "Your month starts here"}
            </h3>
            <p>
              {month.transactions.length
                ? "Try another search or filter."
                : "Add your first transaction to bring your dashboard to life."}
            </p>
            {!month.transactions.length && (
              <button className="primary-button" onClick={onAdd}>
                <Plus size={16} />
                Add transaction
              </button>
            )}
          </div>
        )}
      </div>

      <div className="table-footer">
        <span>
          {rows.length
            ? `${(current - 1) * PAGE + 1} to ${Math.min(current * PAGE, rows.length)} of ${rows.length} transactions`
            : "0 transactions"}
        </span>
        <div className="pagination">
          <button
            className="icon-button"
            aria-label="Previous page"
            disabled={current <= 1}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={17} />
          </button>
          <span>
            {current} / {pages}
          </span>
          <button
            className="icon-button"
            aria-label="Next page"
            disabled={current >= pages}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
      {merchantTransaction && (
        <Modal title="Change merchant" subtitle="Choose the name and logo shown for this transaction." busy={merchantBusy} onClose={() => setMerchantTransaction(null)}>
          <MerchantEditor transaction={merchantTransaction} catalog={catalog} settings={merchants} onClose={() => setMerchantTransaction(null)} onSave={async next => {
            setMerchantBusy(true);
            try {
              setMerchants(await api.saveMerchantSettings(profileId, next));
              setMerchantTransaction(null);
            } finally { setMerchantBusy(false); }
          }} />
        </Modal>
      )}
    </motion.section>
  );
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [year, setYear] = useState(today.getFullYear()),
    [month, setMonth] = useState(today.getMonth() + 1),
    [ledger, setLedger] = useState<YearLedger | null>(null),
    [years, setYears] = useState<number[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [dialogError, setDialogError] = useState(""),
    [busy, setBusy] = useState(false),
    [dialog, setDialog] = useState<DialogState>(null),
    [toast, setToast] = useState(""),
    [navigation, setNavigation] = useState(() => pathToView(window.location.pathname).navigation),
    [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profileId, setProfileId] = useState(() => {
    try {
      return localStorage.getItem("hisabo.activeProfile") || "default";
    } catch {
      return "default";
    }
  });
  const [profilesOpen, setProfilesOpen] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const loadVersion = useRef(0);
  const activeProfile = profiles.find((profile) => profile.id === profileId);
  const profileName = activeProfile?.name || "Personal";
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem("hisabo.sidebarCollapsed") === "true"; }
    catch { return false; }
  });
  function toggleSidebar() {
    setSidebarCollapsed(previous => {
      try { localStorage.setItem("hisabo.sidebarCollapsed", String(!previous)); } catch { /* Optional preference. */ }
      return !previous;
    });
  }
  const [mortgageBusy, setMortgageBusy] = useState(false);
  const [mortgageProjection, setMortgageProjection] = useState<MortgageProjectionState | null>(null);
  const [workspaceView, setWorkspaceView] = useState<"budget" | "mortgage" | "debt" | "goals" | "accounts" | FinanceView>(
    () => pathToView(window.location.pathname).workspaceView,
  );
  const isMortgage = activeProfile?.template === "MORTGAGE";
  const visibleNavigation = primaryNavigation.filter(item => item.id !== "mortgage" || isMortgage);
  const showMortgage = isMortgage && workspaceView === "mortgage";
  const showPlanning = workspaceView === "debt" || workspaceView === "goals";
  const showAccounts = workspaceView === "accounts";
  const showFinance = isFinanceView(workspaceView);
  const reportView = workspaceView === "cashFlow" || workspaceView === "reports" || workspaceView === "insights";
  const activeDestination = workspaceView === "budget" ? navigation :
    workspaceView === "mortgage" ? "mortgage" :
    workspaceView === "paychecks" ? "budgets" :
    workspaceView === "accounts" || workspaceView === "investments" || workspaceView === "netWorth" ? "accounts" :
    reportView ? "overview" : "goals";
  const currentLabel = primaryNavigation.find(item => item.id === activeDestination)?.label ?? "Overview";
  const localViews = activeDestination === "accounts" ? [
    { id: "accounts", label: "Balances" },
    { id: "investments", label: "Investments" },
    { id: "netWorth", label: "Net worth" },
  ] : activeDestination === "goals" ? [
    { id: "goals", label: "Savings" },
    { id: "debt", label: "Debt payoff" },
  ] : activeDestination === "budgets" ? [
    { id: "budgets", label: "Monthly plan" },
    { id: "paychecks", label: "Paycheck plan" },
  ] : reportView ? [
    { id: "cashFlow", label: "Cash flow" },
    { id: "reports", label: "Spending" },
    { id: "insights", label: "Insights" },
  ] : [];
  const [planningBusy, setPlanningBusy] = useState(false);
  const previousProfileId = useRef(profileId);
  useEffect(() => {
    // Only reset on a real profile switch; the initial view comes from the URL.
    if (previousProfileId.current === profileId) return;
    previousProfileId.current = profileId;
    setWorkspaceView("budget");
    setNavigation("overview");
  }, [profileId]);
  useEffect(() => {
    const onPopState = () => {
      const view = pathToView(window.location.pathname);
      setNavigation(view.navigation);
      setWorkspaceView(view.workspaceView);
      window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  useEffect(() => {
    // Keep the URL honest when state changes without going through navigate().
    const path = viewToPath(navigation, workspaceView);
    if (path !== window.location.pathname) window.history.replaceState(null, "", path);
  }, [navigation, workspaceView]);
  const controlsBusy = busy || profileBusy || downloading || mortgageBusy || planningBusy;

  const load = useCallback(
    async (signal?: AbortSignal) => {
      const version = ++loadVersion.current;
      setLoading(true);
      setError("");
      try {
        const profileList = await api.profiles(signal);
        if (signal?.aborted || version !== loadVersion.current) return;
        setProfiles(profileList);
        if (!profileList.some((profile) => profile.id === profileId)) {
          setProfileId("default");
          try {
            localStorage.removeItem("hisabo.activeProfile");
          } catch {
            /* Selection is optional. */
          }
          return;
        }
        const [data, list] = await Promise.all([
          api.year(profileId, year, signal),
          api.years(profileId, signal),
        ]);
        if (signal?.aborted || version !== loadVersion.current) return;
        setLedger(data);
        setYears(list.years);
      } catch (e) {
        if (!signal?.aborted && version === loadVersion.current)
          setError(
            e instanceof ApiError && e.status === 404
              ? "Restart the Java backend in IntelliJ to enable profiles, then click Refresh."
              : e instanceof Error
                ? e.message
                : "Unable to load your ledger.",
          );
      } finally {
        if (!signal?.aborted && version === loadVersion.current)
          setLoading(false);
      }
    },
    [year, profileId],
  );
  function selectProfile(profile: Profile) {
    loadVersion.current++;
    setLedger(null);
    setYears([]);
    setLastSaved(null);
    setDownloadError("");
    setDialog(null);
    setProfilesOpen(false);
    setLoading(true);
    setError("");
    try {
      localStorage.setItem("hisabo.activeProfile", profile.id);
    } catch {
      /* No ledger data is stored in the browser. */
    }
    if (profile.id === profileId) void load();
    else setProfileId(profile.id);
  }
  function profileSaved(profile: Profile, created: boolean) {
    setProfiles((previous) =>
      created
        ? [...previous, profile]
        : previous.map((item) => (item.id === profile.id ? profile : item)),
    );
    selectProfile(profile);
    setToast(
      profile.workbookWarning ||
        (created
          ? `${profile.name} is ready. Start with your first transaction.`
          : `Profile renamed to ${profile.name}.`),
    );
  }
  async function downloadExcel() {
    if (!ledger?.workbook) return;
    setDownloading(true);
    setDownloadError("");
    try {
      const blob = await api.download(profileId, year);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = ledger.workbook.fileName;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setLedger((previous) =>
        previous?.workbook
          ? { ...previous, workbook: { ...previous.workbook, warning: null } }
          : previous,
      );
      setToast(`Downloaded ${ledger.workbook.fileName}`);
    } catch (e) {
      setDownloadError(
        e instanceof Error ? e.message : "Could not download Excel.",
      );
    } finally {
      setDownloading(false);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    setLedger(null);
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  function openDialog(value: DialogState) {
    if (loading || controlsBusy) return;
    setDialogError("");
    setDialog(value);
  }
  async function mutate(action: () => Promise<YearLedger>, message: string) {
    setBusy(true);
    setDialogError("");
    try {
      const result = await action();
      setLedger(result);
      setLastSaved(new Date());
      setDialog(null);
      setToast(message);
      setYears((previous) =>
        [...new Set([...previous, result.year])].sort((a, b) => b - a),
      );
      return true;
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to save.";
      setDialogError(message);
      if (e instanceof ApiError && e.status === 409) {
        try {
          setLedger(await api.year(profileId, year));
        } catch {
          /* Preserve the form and show the original conflict. */
        }
      }
      return false;
    } finally {
      setBusy(false);
    }
  }
  const xmlPath = "/api/profiles/" + encodeURIComponent(profileId) + "/years/" + year + "/xml";
  async function importXml(file: File) {
    setDownloadError("");
    if (file.size > 5 * 1024 * 1024) return setDownloadError("Choose an XML file up to 5 MiB.");
    if (!window.confirm("Import " + file.name + " into " + profileName + " for " + year + "? Only an empty year can be restored.")) return;
    setBusy(true);
    try {
      const result = await apiFetch(xmlPath, {method:"POST", headers:{"Content-Type":"application/xml"}, body:file});
      if (!result.ok) throw new Error((await result.json().catch(() => null))?.detail || "Import failed.");
      await load();
      setToast("Ledger imported");
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : "Import failed.");
    } finally { setBusy(false); }
  }
  function saveLedgerTransaction(draft: TransactionDraft, id?: string) {
    if (!ledger) return Promise.resolve(false);
    const duplicate = ledger.months.some(month => month.transactions.some(existing =>
      existing.id !== id && existing.date === draft.date && existing.type === draft.type &&
      existing.account === draft.account && cents(existing.amount) === cents(draft.amount) &&
      existing.description.trim().toLowerCase() === draft.description.trim().toLowerCase(),
    ));
    if (duplicate && !window.confirm("A transaction with the same details already exists. Save this entry anyway?"))
      return Promise.resolve(false);
    return mutate(
      () => api.saveTransaction(profileId, year, ledger.revision, draft, id),
      id ? "Transaction updated and saved." : "Transaction added and saved.",
    );
  }
  const current = ledger?.months.find((m) => m.number === month),
    summary = current ? summarize(current) : null;
  const categories = ledger?.categories?.entries ?? DEFAULT_BUDGET_CATEGORIES;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        dialog ||
        profilesOpen ||
        showMortgage ||
        showPlanning ||
        showFinance ||
        showAccounts ||
        controlsBusy ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      )
        return;
      if (
        target &&
        (["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName) ||
          target.isContentEditable ||
          target.closest('[role="tablist"]'))
      )
        return;
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        openDialog({ kind: "transaction" });
      } else if (e.key === "ArrowLeft")
        setMonth((m) => (m === 1 ? 12 : m - 1));
      else if (e.key === "ArrowRight")
        setMonth((m) => (m === 12 ? 1 : m + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // openDialog reads the latest state through closure each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialog, profilesOpen, showMortgage, showPlanning, showFinance, showAccounts, controlsBusy, loading]);
  const navigate = (id: string) => {
    if (controlsBusy) return;
    if (id === "mortgage" || id === "debt" || id === "goals" || id === "accounts" || isFinanceView(id)) {
      pushPath(viewToPath(navigation, id));
      setWorkspaceView(id);
      window.scrollTo(0, 0);
      return;
    }
    pushPath(viewToPath(id, "budget"));
    setWorkspaceView("budget");
    setNavigation(id);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  return (
    <div className={`app-shell illustrated-app ${sidebarCollapsed ? "sidebar-is-collapsed" : ""}`}>
      <aside className="sidebar">
        <a
          className="brand"
          href={viewToPath("overview", "budget")}
          onClick={event => { event.preventDefault(); navigate("overview"); }}
        >
          <span className="brand-mark">
            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 4v16M19 4v16M5 12h14"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="brand-name">Hisabo</span>
        </a>
        <button
          className="workspace-switch"
          onClick={() => setProfilesOpen(true)}
          disabled={controlsBusy || !!dialog || profiles.length === 0}
          aria-label="Manage profiles"
        >
          <span className="workspace-icon">
            <Building2 size={20} />
          </span>
          <div>
            <strong>{profileName}</strong>
            <small>Switch or add a profile</small>
          </div>
          <ChevronDown size={14} />
        </button>
        <span className="nav-label">WORKSPACE</span>
        <nav id="primary-navigation" aria-label="Main navigation">
          {visibleNavigation.map(item => (
            <button
              key={item.id}
              aria-label={item.label}
              title={item.label}
              aria-current={activeDestination === item.id ? "page" : undefined}
              disabled={controlsBusy}
              className={activeDestination === item.id ? "nav-item active" : "nav-item"}
              onClick={() => navigate(item.id)}
            >
              {activeDestination === item.id && <motion.span className="nav-active-bg" layoutId="nav-active" transition={navSpring} />}
              <item.icon size={19} />
              <span>{item.label}</span>
              {activeDestination === item.id && <motion.i layoutId="nav-dot" transition={navSpring} />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {session.mode === "google" && <button type="button" className="secondary-button" onClick={() => void logout()}>Sign out</button>}
          <button type="button" className="sidebar-collapse-button" onClick={toggleSidebar}
            aria-expanded={!sidebarCollapsed} aria-controls="primary-navigation"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {sidebarCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            <span>{sidebarCollapsed ? "Expand" : "Collapse sidebar"}</span>
          </button>
          <div className="local-profile">
            <span className="profile-avatar">
              {profileInitials(profileName)}
            </span>
            <div>
              <strong>{profileName}</strong>
              <small>{session.mode === "google" ? "Signed in with Google" : session.mode === "postgres" ? "Local PostgreSQL" : "Saved on your computer"}</small>
            </div>
            <ShieldCheck size={17} />
          </div>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <ChevronRight size={14} />
            <strong>
              {reportView ? "Overview / Reports" : currentLabel}
            </strong>
          </div>
          <div className="topbar-right">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "Pale Sage"} theme`}
              title={`Switch to ${theme === "dark" ? "light" : "Pale Sage"} theme`}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <span className={`connection-status ${error ? "offline" : ""}`}>
              <i />
              {loading
                ? "Connecting…"
                : error
                  ? "Connection unavailable"
                  : "Backend connected"}
            </span>
            <span className="topbar-divider" />
            <button
              className="topbar-profile"
              onClick={() => setProfilesOpen(true)}
              disabled={controlsBusy || !!dialog || profiles.length === 0}
              aria-label={`Profiles: ${profileName}`}
            >
              <span className="profile-circle">
                {profileInitials(profileName)}
              </span>
              <span className="topbar-profile-name">{profileName}</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>
        <div className="main-content" id="overview">
          {localViews.length > 0 && (
            <nav className="workspace-sections" aria-label={reportView ? "Report views" : `${currentLabel} views`}>
              {reportView && <button type="button" disabled={controlsBusy} onClick={() => navigate("overview")}><ChevronLeft size={16} /> Overview</button>}
              {localViews.map(item => (
                <button key={item.id} type="button" disabled={controlsBusy}
                  aria-current={(workspaceView === "budget" ? navigation : workspaceView) === item.id ? "page" : undefined}
                  onClick={() => navigate(item.id)}>
                  {item.label}
                </button>
              ))}
            </nav>
          )}
          {isMortgage && (
            <div hidden={!showMortgage}>
              <MortgageWorkspace
                key={profileId}
                profileId={profileId}
                name={profileName}
                onBusyChange={setMortgageBusy}
                onProjectionChange={setMortgageProjection}
              />
            </div>
          )}
          {showPlanning && activeProfile && (
            <PlanningWorkspace
              key={profileId + ":" + workspaceView}
              profileId={profileId}
              profileName={profileName}
              mode={workspaceView}
              onBusyChange={setPlanningBusy}
            />
          )}
          {showFinance && activeProfile && (
            <FinanceWorkspace
              key={profileId + ":" + workspaceView}
              mode={workspaceView}
              profileId={profileId}
              profileName={profileName}
              mortgageProfile={isMortgage}
              liveMortgage={mortgageProjection}
              onBusyChange={setPlanningBusy}
              ledger={ledger}
              year={year}
              month={month}
              setMonth={setMonth}
              years={years}
              setYear={setYear}
              loading={loading}
              error={error}
            />
          )}
          {showAccounts && activeProfile && <AccountsWorkspace key={profileId} profile={profileId} name={profileName} />}
          <div hidden={showMortgage || showPlanning || showFinance || showAccounts}>
            <motion.div
              className={`page-heading ${navigation === "overview" ? "overview-illustrated-heading" : "illustrated-page-heading"}`}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: easeOut }}
            >
              <div>
                <span className="overline">Your financial workspace</span>
                <h1>{navigation === "budgets" ? "Budget" : navigation === "transactions" ? "Transactions" : "Personal finance dashboard"}</h1>
                <p>
                  <strong className="overview-profile-name">
                    {profileName}
                  </strong>
                  {session.mode === "google" ? ", saved to your account" : ", saved on this computer"}
                </p>
              </div>
              {navigation === "overview" ? <img className="finance-welcome-illustration" src="/illustrations/finance-welcome.png" alt="" width="1774" height="887" decoding="async" /> : <PageIllustration page={navigation === "budgets" ? "budget" : "transactions"} />}
              <div className="heading-actions">
                {navigation === "overview" && <button type="button" className="secondary-button" disabled={controlsBusy} onClick={() => navigate("cashFlow")}><BarChart3 size={17} /> Reports</button>}
                {navigation === "budgets" && <button type="button" className="secondary-button" disabled={controlsBusy} onClick={() => openDialog({ kind: "categories" })}><SlidersHorizontal size={17} /> Manage categories</button>}
                <details style={{position:"relative"}}>
                  <summary className="secondary-button" style={{cursor:"pointer"}}>XML</summary>
                  <div style={{position:"absolute",right:0,zIndex:20,padding:10,background:"var(--surface, white)",borderRadius:10,boxShadow:"0 6px 24px #0002",minWidth:170}}>
                    <a className="secondary-button" href={xmlPath} download>Download XML</a>
                    <label className="secondary-button" style={{cursor:"pointer"}}>Import XML
                      <input type="file" hidden accept=".xml,application/xml" disabled={controlsBusy || loading || !ledger} onChange={e=>{
                        const file=e.currentTarget.files?.[0]; e.currentTarget.value="";
                        if(file) void importXml(file);
                      }}/>
                    </label>
                  </div>
                </details>
                <button
                  className="secondary-button refresh-button"
                  aria-label="Refresh from backend"
                  onClick={() => void load()}
                  disabled={loading || controlsBusy}
                >
                  <RefreshCw size={17} className={loading ? "spin" : ""} />
                  <span>Refresh</span>
                </button>
                  <button
                    className="secondary-button"
                    title={ledger?.workbook?.fileName || `Download ${profileName} ${year} workbook`}
                    disabled={controlsBusy || loading || !ledger?.workbook}
                    onClick={() => void downloadExcel()}
                  >
                    {downloading ? (
                      <LoaderCircle size={16} className="spin" />
                    ) : (
                      <FileSpreadsheet size={16} />
                    )}
                    <span>{downloading ? "Preparing…" : "Download Excel"}</span>
                  </button>
                <button
                  className="primary-button"
                  title="New transaction (N)"
                  onClick={() => openDialog({ kind: "transaction" })}
                  disabled={!ledger || loading || controlsBusy}
                >
                  <Plus size={18} />
                  New transaction
                </button>
              </div>
            </motion.div>
            <motion.div
              className="period-bar"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: easeOut }}
            >
              <MonthPicker year={year} month={month} disabled={controlsBusy}
                onChange={(nextYear, nextMonth) => {
                  if (nextYear !== year) {
                    loadVersion.current++;
                    setLedger(null);
                    setLastSaved(null);
                    setDownloadError("");
                    setYear(nextYear);
                  }
                  setMonth(nextMonth);
                }} />
            </motion.div>
            {(ledger?.workbook?.warning || downloadError) && (
              <div className="error-banner" role="alert">
                <CircleAlert size={21} />
                <div>
                  <strong>Excel needs attention</strong>
                  <p>{downloadError || ledger?.workbook?.warning}</p>
                </div>
              </div>
            )}
            {error && (
              <div className="error-banner" role="alert">
                <CircleAlert size={21} />
                <div>
                  <strong>We couldn’t load your ledger</strong>
                  <p>{error}</p>
                </div>
                <button
                  className="secondary-button"
                  onClick={() => void load()}
                >
                  Retry
                </button>
              </div>
            )}
            <AnimatePresence mode="wait">
            {loading && !ledger && (
              <motion.div
                key="skeleton"
                className="loading-grid"
                aria-live="polite"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="loading-message">
                  <LoaderCircle size={24} className="spin" />
                  Opening your {year} ledger…
                </div>
                {[1, 2, 3, 4].map((n) => (
                  <div className="skeleton-card" key={n} />
                ))}
                <div className="skeleton-panel" />
              </motion.div>
            )}
            {ledger && current && summary && (
              <motion.div
                key={`${profileId}-${year}`}
                id="month-content"
                role="region"
                aria-label={`${MONTHS[month - 1]} ${year} ledger`}
                className={`dashboard-content ${loading ? "refreshing" : ""}`}
                variants={staggerGroup}
                initial="hidden"
                animate="show"
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
              >
                <motion.div className="period-caption" variants={riseIn}>
                  <h2>
                    <motion.span
                      key={`${year}-${month}`}
                      className="period-month"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: easeOut }}
                    >
                      {MONTHS[month - 1]}
                    </motion.span>{" "}
                    <span>{year}</span>
                  </h2>
                  <div>
                    <span className="save-status">
                      <CheckCircle2 size={14} />
                      {lastSaved
                        ? `Saved at ${lastSaved.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`
                        : "Loaded from your ledger"}
                    </span>
                    {ledger.demo && (
                      <span className="demo-pill">Sample ledger</span>
                    )}
                  </div>
                </motion.div>
                {navigation === "overview" && <>
                <motion.section className="metrics-grid focused-metrics" aria-label="Monthly financial totals" variants={staggerGroup}>
                  <motion.article className="metric-card" variants={riseIn}>
                    <div className="metric-label">Income received <img className="overview-metric-art" src="/illustrations/overview-income.png" alt="" width="76" height="76" /></div>
                    <div className="metric-value"><AnimatedNumber format={value => money(value, 2)} value={summary.income} /></div>
                    <div className="metric-footnote">{current.transactions.filter(transaction => transaction.type === "INCOME").length} income transactions this month</div>
                  </motion.article>
                  <motion.article className="metric-card" variants={riseIn}>
                    <div className="metric-label">Spent so far <img className="overview-metric-art" src="/illustrations/overview-spent.png" alt="" width="76" height="76" /></div>
                    <div className="metric-value"><AnimatedNumber format={value => money(value, 2)} value={summary.expense} /></div>
                    <div className="metric-footnote">Recorded expenses after refunds</div>
                  </motion.article>
                  <motion.article className="metric-card" variants={riseIn}>
                    <div className="metric-label">Left after spending <img className="overview-metric-art" src="/illustrations/overview-remaining.png" alt="" width="76" height="76" /></div>
                    <div className="metric-value"><AnimatedNumber format={value => money(value, 2)} value={summary.balance} /></div>
                    <div className="metric-footnote">{summary.balance < 0 ? "Spending exceeded income this month" : "Actual savings from this month's income"}</div>
                  </motion.article>
                </motion.section>
                  <OverviewVisuals ledger={ledger} month={current} categories={categories} onReports={() => navigate("cashFlow")} />
                  {activeProfile && <OverviewExtras key={profileId} profile={profileId} month={current}
                    categories={categories} mortgageProfile={isMortgage} navigate={navigate} />}
                  <div className="overview-mini-calendar"><SpendingCalendar month={current} year={year} /></div>
                </>}
                {navigation === "budgets" && activeProfile && <MonthlyBudgetExtras
                  key={`${profileId}:${year}:${month}`} profile={profileId} year={year} month={current}
                  categories={categories} previous={ledger.months.find(row => row.number === month - 1)?.budgets}
                  busy={busy} onSave={budgets => mutate(() => api.budgets(profileId, year, month, ledger.revision, budgets), "Budget saved.")}
                />}
                {navigation === "transactions" && <>
                <Transactions
                  key={profileId}
                  profileId={profileId}
                  categories={categories}
                  month={current}
                  year={year}
                  busy={busy}
                  quickError={dialog ? "" : dialogError}
                  deleted={ledger.deletedTransactions?.filter(t => Number(t.date.slice(5, 7)) === month) ?? []}
                  onRestore={transaction => void mutate(() => api.restoreTransaction(profileId, year, ledger.revision, transaction.id), "Transaction restored.")}

                  onAdd={() => openDialog({ kind: "transaction" })}
                  onQuickAdd={saveLedgerTransaction}
                  onEdit={(transaction) =>
                    openDialog({ kind: "transaction", transaction })
                  }
                  onDelete={(transaction) =>
                    openDialog({ kind: "delete", transaction })
                  }
                />

                </>}
                <motion.footer className="page-footer" variants={riseIn}>
                  <span>
                    <ShieldCheck size={15} />
                    {session.mode === "google" ? "Signed in · Account ledger" : "Your data stays on your computer."}
                  </span>
                  <span>Hisabo, {year} ledger, USD</span>
                </motion.footer>
              </motion.div>
            )}
            </AnimatePresence>
          </div>
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {visibleNavigation.map(item => (
          <button key={item.id} type="button" disabled={controlsBusy}
            aria-label={item.label}
            aria-current={activeDestination === item.id ? "page" : undefined}
            className={activeDestination === item.id ? "active" : ""}
            onClick={() => navigate(item.id)}>
            <item.icon size={20} /><span>{item.mobileLabel}</span>
          </button>
        ))}
      </nav>
      <AnimatePresence>
      {profilesOpen && (
        <Modal
          key="profiles"
          title="Your profiles"
          subtitle="One app. A separate space for each budget."
          busy={profileBusy}
          onClose={() => setProfilesOpen(false)}
        >
          <ProfileManager
            profiles={profiles}
            activeId={profileId}
            busy={profileBusy}
            setBusy={setProfileBusy}
            onSelect={selectProfile}
            onSaved={profileSaved}
            onDeleted={(remaining, removed) => {
              setProfiles(remaining);
              if (removed.id === profileId) selectProfile(remaining.find(profile => profile.id === "default")!);
              setToast(`${removed.name} deleted. You can restore it in Your profiles.`);
            }}
            onRestored={(profile) => {
              setProfiles(previous => [...previous.filter(item => item.id !== profile.id), profile]);
              setToast(`${profile.name} restored.`);
            }}
          />
        </Modal>
      )}
      </AnimatePresence>
      <AnimatePresence>
      {dialog && ledger && current && (
        <Modal
          key="dialog"
          title={
            dialog.kind === "transaction"
              ? dialog.transaction
                ? "Edit transaction"
                : "New transaction"
              : dialog.kind === "categories"
                ? "Manage categories"
                : dialog.kind === "budgets"
                  ? "Shape your monthly budget"
                  : "Delete transaction?"
          }
          subtitle={
            dialog.kind === "transaction"
              ? "A clear record starts with the details."
              : dialog.kind === "categories"
                ? `${profileName} · Categories apply across all months and years`
                : dialog.kind === "budgets"
                  ? `${MONTHS[month - 1]} ${year} · Spending limits in USD`
                  : "You can restore it from Deleted this month."
          }
          busy={busy}
          onClose={() => setDialog(null)}
        >
          {dialog.kind === "transaction" ? (
            <TransactionForm
              categories={categories}
              transaction={dialog.transaction}
              year={year}
              month={month}
              busy={busy}
              error={dialogError}
              onClose={() => setDialog(null)}
              onSave={(draft, id) => void saveLedgerTransaction(draft, id)}
            />
          ) : dialog.kind === "categories" ? (
            <CategoryManager
              supported={!!ledger.categories}
              catalog={
                ledger.categories ?? { revision: 0, entries: categories }
              }
              busy={busy}
              error={dialogError}
              onClose={() => setDialog(null)}
              onSave={(catalog) =>
                void mutate(
                  () => api.categories(profileId, year, catalog),
                  "Budget categories saved for this profile.",
                )
              }
            />
          ) : dialog.kind === "budgets" ? (
            <BudgetForm
              categories={categories}
              month={current}
              busy={busy}
              error={dialogError}
              onClose={() => setDialog(null)}
              onSave={(budgets) =>
                void mutate(
                  () =>
                    api.budgets(
                      profileId,
                      year,
                      month,
                      ledger.revision,
                      budgets,
                    ),
                  "Budget saved. Following months will use this plan unless they have their own budget.",
                )
              }
            />
          ) : (
            <div>
              <div className="delete-summary">
                <span>{dialog.transaction.description}</span>
                <strong>{money(dialog.transaction.amount, 2)}</strong>
              </div>
              {dialogError && (
                <p className="form-error" role="alert">
                  {dialogError}
                </p>
              )}
              <div className="dialog-actions">
                <button
                  className="secondary-button"
                  onClick={() => setDialog(null)}
                  disabled={busy}
                >
                  Keep transaction
                </button>
                <button
                  className="danger-button"
                  disabled={busy}
                  onClick={() =>
                    void mutate(
                      () =>
                        api.deleteTransaction(
                          profileId,
                          year,
                          ledger.revision,
                          dialog.transaction.id,
                        ),
                      "Transaction deleted and ledger saved.",
                    )
                  }
                >
                  {busy ? (
                    <LoaderCircle size={16} className="spin" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                  Delete transaction
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}
      </AnimatePresence>
      <AnimatePresence>
        {toast && (
          <motion.div
            key="toast"
            className="toast"
            role="status"
            initial={{ opacity: 0, y: 18, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 10, x: "-50%", transition: { duration: 0.18 } }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          >
            <CheckCircle2 size={20} />
            {toast}
            <button
              aria-label="Dismiss notification"
              onClick={() => setToast("")}
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
