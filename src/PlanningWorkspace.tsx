import PageIllustration from "./PageIllustration";
import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { api } from "./api";
import { money } from "./data";
import { debtProjection, goalProgress, localDay } from "./planning";
import type { Debt, Goal, Plan, Strategy } from "./planning";

function savingsArtwork(name: string) {
  if (/home|house|deposit|property|down payment/i.test(name)) return "home";
  if (/travel|trip|vacation|holiday|flight/i.test(name)) return "travel";
  if (/emergency|rainy|buffer|safety/i.test(name)) return "emergency";
  return "general";
}

const dollars = (n: number) => money(n, 2);
const types = [
  "Credit card",
  "Auto loan",
  "Student loan",
  "Personal loan",
  "Medical",
  "Mortgage",
  "Other",
];
const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Could not complete the request.";
const payoff = (months: number) => {
  const date = new Date();
  return new Date(
    date.getFullYear(),
    date.getMonth() + months,
    1,
  ).toLocaleDateString("en-US", { month: "short", year: "numeric" });
};
const strategies: { id: Strategy; name: string; description: string }[] = [
  {
    id: "avalanche",
    name: "Avalanche",
    description: "Highest interest rate first",
  },
  {
    id: "snowball",
    name: "Snowball",
    description: "Smallest starting balance first",
  },
  {
    id: "listed",
    name: "Custom order",
    description: "Top debt in your list first",
  },
];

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
  step = "0.01",
}: {
  name: string;
  value?: number;
  min?: number;
  step?: string;
}) {
  return (
    <input
      name={name}
      type="number"
      min={min}
      max={100000000}
      step={step}
      required
      defaultValue={value}
    />
  );
}
function Actions({
  busy,
  close,
  label = "Save",
}: {
  busy: boolean;
  close: () => void;
  label?: string;
}) {
  return (
    <div className="planning-actions">
      <button
        className="secondary-button"
        type="button"
        disabled={busy}
        onClick={close}
      >
        Cancel
      </button>
      <button className="primary-button" disabled={busy}>
        {label}
      </button>
    </div>
  );
}

export default function PlanningWorkspace({
  profileId,
  profileName,
  mode,
  onBusyChange,
}: {
  profileId: string;
  profileName: string;
  mode: "debt" | "goals";
  onBusyChange: (busy: boolean) => void;
}) {
  const [plan, setPlan] = useState<Plan>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [version, reload] = useState(0);
  const [debtEdit, setDebtEdit] = useState<Debt | "new" | null>(null);
  const [goalEdit, setGoalEdit] = useState<Goal | "new" | null>(null);
  const [movement, setMovement] = useState<string | null>(null);
  const [archive, setArchive] = useState(false);
  const [remove, setRemove] = useState<string | null>(null);
  const [strategy, setStrategy] = useState<Strategy>("avalanche");
  const today = localDay();
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api
      .planning(profileId, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setPlan(value);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorText(e));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [profileId, version]);
  async function save(patch: Partial<Plan>, done?: () => void) {
    if (!plan || busy) return;
    setBusy(true);
    onBusyChange(true);
    setError("");
    try {
      setPlan(await api.savePlanning(profileId, { ...plan, ...patch }));
      done?.();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  }
  function submit(
    event: FormEvent<HTMLFormElement>,
    apply: (form: FormData) => void,
  ) {
    event.preventDefault();
    apply(new FormData(event.currentTarget));
  }
  const fail = error && (
    <div className="form-error" role="alert">
      {error}{" "}
      <button
        type="button"
        className="secondary-button"
        disabled={busy || loading}
        onClick={() => reload((n) => n + 1)}
      >
        Reload plan
      </button>
    </div>
  );
  const title = mode === "debt" ? "Debt planner" : "Savings goals";
  return (
    <section
      className={`planning-page ${mode === "goals" ? "savings-studio" : "debt-studio"}`}
      aria-label={title}
      aria-busy={loading || busy}
    >
      <header className="page-heading illustrated-page-heading">
        <div>
          <span className="overline">{profileName} workspace</span>
          <h1>{title}</h1>
          <p>
            {mode === "debt"
              ? "Compare payoff strategies and plan your extra payments."
              : "Set targets and record what you set aside."}
          </p>
        </div>
        <PageIllustration page={mode} />
        {plan && (
          <button
            type="button"
            className="primary-button"
            disabled={busy || loading}
            onClick={() =>
              mode === "debt"
                ? setDebtEdit("new")
                : (setArchive(false), setGoalEdit("new"))
            }
          >
            <Plus size={16} />
            {mode === "debt" ? "Add debt" : "Add goal"}
          </button>
        )}
      </header>
      {fail}
      {loading ? (
        <p role="status">Loading your plan…</p>
      ) : (
        plan && (
          <div className="planning-content" inert={busy}>
            {mode === "debt" ? (
              <>
                <section className="panel planning-panel debt-overview-card">
                  <header className="snapshot-card-header">
                    <div><span className="snapshot-eyebrow">Your starting point</span><h2>Your debts</h2></div>
                    <span className="snapshot-art-stage"><img src="/illustrations/debt-debts.png" alt="" width="140" height="140" /></span>
                  </header>
                  {debtEdit && (
                    <form
                      key={debtEdit === "new" ? "new" : debtEdit.id}
                      className="planning-form"
                      onSubmit={(e) =>
                        submit(e, (f) => {
                          const debt: Debt = {
                            id:
                              debtEdit === "new"
                                ? crypto.randomUUID()
                                : debtEdit.id,
                            name: String(f.get("name")).trim(),
                            type: String(f.get("type")),
                            balance: Number(f.get("balance")),
                            rate: Number(f.get("rate")),
                            minimum: Number(f.get("minimum")),
                          };
                          if (!debt.name) {
                            setError("Enter a debt name.");
                            return;
                          }
                          void save(
                            {
                              debts:
                                debtEdit === "new"
                                  ? [...plan.debts, debt]
                                  : plan.debts.map((d) =>
                                      d.id === debt.id ? debt : d,
                                    ),
                            },
                            () => setDebtEdit(null),
                          );
                        })
                      }
                    >
                      <h3>{debtEdit === "new" ? "New debt" : "Edit debt"}</h3>
                      <div className="planning-fields">
                        <Field label="Debt name">
                          <input
                            name="name"
                            required
                            maxLength={80}
                            defaultValue={
                              debtEdit === "new" ? "" : debtEdit.name
                            }
                          />
                        </Field>
                        <Field label="Debt type">
                          <select
                            name="type"
                            defaultValue={
                              debtEdit === "new" ? types[0] : debtEdit.type
                            }
                          >
                            {types.map((t) => (
                              <option key={t}>{t}</option>
                            ))}
                          </select>
                        </Field>
                        <Field label="Current balance">
                          <Amount
                            name="balance"
                            value={
                              debtEdit === "new" ? undefined : debtEdit.balance
                            }
                          />
                        </Field>
                        <Field label="Annual interest rate (%)">
                          <input
                            name="rate"
                            type="number"
                            min="0"
                            max="100"
                            step="0.0001"
                            required
                            defaultValue={
                              debtEdit === "new" ? 0 : debtEdit.rate
                            }
                          />
                        </Field>
                        <Field label="Monthly minimum payment">
                          <Amount
                            name="minimum"
                            min={0.01}
                            value={
                              debtEdit === "new" ? undefined : debtEdit.minimum
                            }
                          />
                        </Field>
                      </div>
                      <Actions
                        busy={busy}
                        close={() => setDebtEdit(null)}
                        label="Save debt"
                      />
                    </form>
                  )}
                  {!plan.debts.length && !debtEdit && (
                    <p>
                      Add a credit card or loan to see when you could pay it
                      off.
                    </p>
                  )}
                  {plan.debts.length > 0 && (
                    <div className="planning-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>Debt</th>
                            <th>Balance</th>
                            <th>APR</th>
                            <th>Minimum</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {plan.debts.map((d, i) => (
                            <tr key={d.id}>
                              <th scope="row">
                                {d.name}
                                <small>{d.type}</small>
                              </th>
                              <td>{dollars(d.balance)}</td>
                              <td>{d.rate}%</td>
                              <td>{dollars(d.minimum)}</td>
                              <td>
                                <div className="planning-actions">
                                  {([-1, 1] as const).map((dir) => (
                                    <button
                                      type="button"
                                      key={dir}
                                      className="icon-button"
                                      aria-label={`Move ${d.name} ${dir < 0 ? "up" : "down"}`}
                                      disabled={
                                        i + dir < 0 ||
                                        i + dir >= plan.debts.length
                                      }
                                      onClick={() => {
                                        const debts = [...plan.debts];
                                        [debts[i], debts[i + dir]] = [
                                          debts[i + dir],
                                          debts[i],
                                        ];
                                        void save({ debts });
                                      }}
                                    >
                                      {dir < 0 ? (
                                        <ArrowUp size={15} />
                                      ) : (
                                        <ArrowDown size={15} />
                                      )}
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    className="icon-button"
                                    aria-label={`Edit ${d.name}`}
                                    onClick={() => setDebtEdit(d)}
                                  >
                                    <Pencil size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    className="icon-button"
                                    aria-label={`Remove ${d.name}`}
                                    onClick={() => setRemove(d.id)}
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                                {remove === d.id && (
                                  <div className="planning-actions">
                                    <button
                                      type="button"
                                      className="secondary-button"
                                      onClick={() => setRemove(null)}
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      className="secondary-button"
                                      onClick={() =>
                                        void save(
                                          {
                                            debts: plan.debts.filter(
                                              (x) => x.id !== d.id,
                                            ),
                                          },
                                          () => {
                                            setRemove(null);
                                            setDebtEdit(null);
                                          },
                                        )
                                      }
                                    >
                                      Confirm removal
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
                {!!plan.debts.some((d) => d.balance > 0) && (
                  <section className="panel planning-panel debt-comparison-card">
                    <header className="snapshot-card-header">
                      <div><span className="snapshot-eyebrow">Find your path</span><h2>Payoff comparison</h2></div>
                      <span className="snapshot-art-stage"><img src="/illustrations/debt-comparison.png" alt="" width="140" height="140" /></span>
                    </header>
                    <form
                      key={plan.extra}
                      className="planning-extra"
                      onSubmit={(e) =>
                        submit(
                          e,
                          (f) => void save({ extra: Number(f.get("extra")) }),
                        )
                      }
                    >
                      <Field label="Extra toward debt each month">
                        <Amount name="extra" value={plan.extra} />
                      </Field>
                      <button className="secondary-button">
                        Update comparison
                      </button>
                    </form>
                    <div className="planning-comparisons">
                      {strategies.map((s) => {
                        const result = debtProjection(
                          plan.debts,
                          plan.extra,
                          s.id,
                        );
                        return (
                          <button
                            key={s.id}
                            type="button"
                            className="planning-strategy"
                            aria-pressed={strategy === s.id}
                            onClick={() => setStrategy(s.id)}
                          >
                            <span className="debt-strategy-heading"><strong>{s.name}</strong><img src={`/illustrations/debt-${s.id}.png`} alt="" width="96" height="96" /></span>
                            <small>{s.description}</small>
                            <b>
                              {result.months === null
                                ? "Over 50 years"
                                : payoff(result.months)}
                            </b>
                            <span>
                              {result.months === null
                                ? "Increase the monthly payment"
                                : `${result.months} months · ${dollars(result.interest!)} interest`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {(() => {
                      const result = debtProjection(
                        plan.debts,
                        plan.extra,
                        strategy,
                      );
                      return (
                        <>
                          <p>
                            Monthly payment budget:{" "}
                            <strong>{dollars(result.budget)}</strong>. Freed
                            payments roll to the next debt.
                          </p>
                          {!!result.milestones.length && (
                            <ul className="planning-milestones">
                              {result.milestones.map((d) => (
                                <li key={d.id}>
                                  <span>{d.name}</span>
                                  <strong>{payoff(d.paidMonth)}</strong>
                                </li>
                              ))}
                            </ul>
                          )}
                        </>
                      );
                    })()}
                    <small>
                      Estimates start next month and assume fixed rates, no new
                      charges or fees, and regular monthly payments. Debts are
                      entered manually and are separate from the mortgage
                      planner.
                    </small>
                  </section>
                )}
              </>
            ) : (
              <>
                {goalEdit && (
                  <section className="panel planning-panel">
                    <form
                      key={goalEdit === "new" ? "new" : goalEdit.id}
                      className="planning-form"
                      onSubmit={(e) =>
                        submit(e, (f) => {
                          const goal: Goal = {
                            id:
                              goalEdit === "new"
                                ? crypto.randomUUID()
                                : goalEdit.id,
                            name: String(f.get("name")).trim(),
                            target: Number(f.get("target")),
                            starting: Number(f.get("starting")),
                            deadline: String(f.get("deadline")) || null,
                            archived: goalEdit !== "new" && goalEdit.archived,
                            movements:
                              goalEdit === "new" ? [] : goalEdit.movements,
                          };
                          if (!goal.name) {
                            setError("Enter a goal name.");
                            return;
                          }
                          void save(
                            {
                              goals:
                                goalEdit === "new"
                                  ? [...plan.goals, goal]
                                  : plan.goals.map((g) =>
                                      g.id === goal.id ? goal : g,
                                    ),
                            },
                            () => setGoalEdit(null),
                          );
                        })
                      }
                    >
                      <h2>
                        {goalEdit === "new"
                          ? "New savings goal"
                          : "Edit savings goal"}
                      </h2>
                      <div className="planning-fields">
                        <Field label="Goal name">
                          <input
                            name="name"
                            placeholder="Emergency fund, travel, new car…"
                            required
                            maxLength={80}
                            defaultValue={
                              goalEdit === "new" ? "" : goalEdit.name
                            }
                          />
                        </Field>
                        <Field label="Target amount">
                          <Amount
                            name="target"
                            min={0.01}
                            value={
                              goalEdit === "new" ? undefined : goalEdit.target
                            }
                          />
                        </Field>
                        <Field label="Starting savings">
                          <Amount
                            name="starting"
                            value={goalEdit === "new" ? 0 : goalEdit.starting}
                          />
                        </Field>
                        <Field label="Target date (optional)">
                          <input
                            name="deadline"
                            type="date"
                            defaultValue={
                              goalEdit === "new"
                                ? ""
                                : (goalEdit.deadline ?? "")
                            }
                          />
                        </Field>
                      </div>
                      <Actions
                        busy={busy}
                        close={() => setGoalEdit(null)}
                        label="Save goal"
                      />
                    </form>
                  </section>
                )}
                <div className="planning-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    aria-pressed={!archive}
                    onClick={() => setArchive(false)}
                  >
                    Active goals
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    aria-pressed={archive}
                    onClick={() => setArchive(true)}
                  >
                    Archived
                  </button>
                </div>
                {!plan.goals.some((g) => g.archived === archive) &&
                  !goalEdit && (
                    <section className="panel planning-panel savings-goal-card">
                      <header className="snapshot-card-header">
                        <h2>{archive ? "No archived goals" : "What are you saving for?"}</h2>
                        <span className="snapshot-art-stage"><img src="/illustrations/savings-general.png" alt="" width="140" height="140" /></span>
                      </header>
                      {!archive && (
                        <p>
                          Add a goal to see how much to set aside each month.
                        </p>
                      )}
                    </section>
                  )}
                <div className="planning-goals">
                  {plan.goals
                    .filter((g) => g.archived === archive)
                    .map((g) => {
                      const progress = goalProgress(g, today);
                      return (
                        <section className="panel planning-panel savings-goal-card" key={g.id}>
                          <header className="snapshot-card-header">
                            <div><span className="snapshot-eyebrow">{g.archived ? "Archived goal" : "Build your future"}</span><h2>{g.name}</h2></div>
                            <span className="snapshot-art-stage"><img src={`/illustrations/savings-${savingsArtwork(g.name)}.png`} alt="" width="140" height="140" /></span>
                          </header>
                          <p>
                            <strong className="savings-amount">{dollars(progress.saved)}</strong><span className="savings-target"> saved of{" "}</span>
                            {dollars(g.target)}
                          </p>
                          <div className="savings-progress-heading"><span>Goal progress</span><strong>{Math.round(progress.percent)}%</strong></div>
                          <progress
                            max={100}
                            value={progress.percent}
                            aria-label={`${g.name} progress`}
                          />
                          <small>
                            {progress.remaining === 0
                              ? "Goal reached"
                              : `${dollars(progress.remaining)} to go`}
                            {g.deadline && ` · Target: ${g.deadline}`}
                          </small>
                          {progress.remaining > 0 &&
                            progress.monthly !== null && (
                              <p>
                                <strong>
                                  {dollars(progress.monthly)}/month
                                </strong>{" "}
                                from this month through the target month
                              </p>
                            )}
                          {progress.remaining > 0 &&
                            g.deadline &&
                            g.deadline < today && (
                              <p>Target date has passed.</p>
                            )}
                          <div className="planning-actions">
                            {!g.archived && (
                              <button
                                type="button"
                                className="secondary-button"
                                onClick={() =>
                                  setMovement(movement === g.id ? null : g.id)
                                }
                              >
                                Record savings
                              </button>
                            )}
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() => setGoalEdit(g)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() =>
                                void save({
                                  goals: plan.goals.map((x) =>
                                    x.id === g.id
                                      ? { ...x, archived: !x.archived }
                                      : x,
                                  ),
                                })
                              }
                            >
                              {g.archived ? "Restore" : "Archive"}
                            </button>
                          </div>
                          {!g.archived && movement === g.id && (
                            <form
                              className="planning-form"
                              onSubmit={(e) =>
                                submit(e, (f) => {
                                  const amount =
                                    Number(f.get("amount")) *
                                    (f.get("kind") === "withdraw" ? -1 : 1);
                                  void save(
                                    {
                                      goals: plan.goals.map((x) =>
                                        x.id === g.id
                                          ? {
                                              ...x,
                                              movements: [
                                                ...x.movements,
                                                {
                                                  id: crypto.randomUUID(),
                                                  date: String(f.get("date")),
                                                  amount,
                                                },
                                              ],
                                            }
                                          : x,
                                      ),
                                    },
                                    () => setMovement(null),
                                  );
                                })
                              }
                            >
                              <div className="planning-fields">
                                <Field label="Entry type">
                                  <select name="kind">
                                    <option value="deposit">
                                      Contribution
                                    </option>
                                    <option value="withdraw">Withdrawal</option>
                                  </select>
                                </Field>
                                <Field label="Amount">
                                  <Amount name="amount" min={0.01} />
                                </Field>
                                <Field label="Date">
                                  <input
                                    name="date"
                                    type="date"
                                    max={today}
                                    defaultValue={today}
                                    required
                                  />
                                </Field>
                              </div>
                              <Actions
                                busy={busy}
                                close={() => setMovement(null)}
                                label="Save entry"
                              />
                            </form>
                          )}
                          {!!g.movements.length && (
                            <details>
                              <summary>
                                Contribution and withdrawal history
                              </summary>
                              <ul className="planning-milestones">
                                {[...g.movements]
                                  .reverse()
                                  .sort((a, b) => b.date.localeCompare(a.date))
                                  .map((m) => (
                                    <li key={m.id}>
                                      <span>
                                        {m.date} ·{" "}
                                        {m.amount > 0
                                          ? "Contribution"
                                          : "Withdrawal"}
                                      </span>
                                      <strong>
                                        {dollars(Math.abs(m.amount))}
                                      </strong>
                                    </li>
                                  ))}
                              </ul>
                            </details>
                          )}
                        </section>
                      );
                    })}
                </div>
                <p className="planning-note">
                  Savings entries track progress here. They don’t move money or
                  change your monthly ledger.
                </p>
              </>
            )}
          </div>
        )
      )}
    </section>
  );
}
