import { useEffect, useMemo, useState } from "react";
import { Chart } from "./Charts";
import { api } from "./api";
import { money, sum } from "./data";
import { nextPaymentMonth } from "./mortgage";
import type {
  MortgageAnalysis,
  MortgageInput,
  MortgageSchedule,
} from "./mortgage";
import { useChartColors } from "./theme";

const views = [
  "Interest",
  "Payment breakdown",
  "Extra per month",
  "Lump sums",
  "Milestones",
] as const;
type View = (typeof views)[number];
const usd = (value: number) => money(value, 2);
const milestones = [25, 50, 75, 100];

function interestAt(schedule: MortgageSchedule, date: string) {
  return (
    schedule.payments
      .slice()
      .reverse()
      .find((payment) => payment.date <= date)?.cumulativeInterest ?? 0
  );
}

export default function MortgageGraphs({
  profile,
  inputJson,
  analysis,
}: {
  profile: string;
  inputJson: string;
  analysis: MortgageAnalysis;
}) {
  const input = useMemo(
    () => JSON.parse(inputJson) as MortgageInput,
    [inputJson],
  );
  const [mode, setMode] = useState<View>("Interest");
  const [year, setYear] = useState("all");
  const [extra, setExtra] = useState(input.scenario.monthlyExtra);
  const [comparison, setComparison] = useState<MortgageAnalysis>();
  const [monthlyOnly, setMonthlyOnly] = useState<MortgageAnalysis>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const colors = useChartColors();
  useEffect(() => {
    if (mode !== "Lump sums") return;
    const controller = new AbortController();
    setMonthlyOnly(undefined);
    setError("");
    api
      .previewMortgage(
        profile,
        {
          ...input,
          scenario: {
            ...input.scenario,
            oneTimePayments: [],
            oneTimeExtra: 0,
            oneTimeMonth: null,
            extraPrincipalOverrides: [],
          },
        },
        controller.signal,
      )
      .then((result) => {
        if (!controller.signal.aborted) setMonthlyOnly(result);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, [mode, profile, input]);
  const { baseline, accelerated } = analysis;
  const dates = [
    ...new Set(
      [
        ...baseline.payments,
        ...accelerated.payments,
        ...(monthlyOnly?.accelerated.payments ?? []),
      ].map((payment) => payment.date),
    ),
  ].sort();
  const payments = accelerated.payments;
  const years = [
    ...new Set(payments.map((payment) => payment.date.slice(0, 4))),
  ];
  const labels =
    mode === "Payment breakdown"
      ? year === "all"
        ? years
        : payments
            .filter((payment) => payment.date.startsWith(year))
            .map((payment) => payment.date)
      : dates;
  const chartSeries =
    mode === "Payment breakdown"
      ? [
          {
            name: "Principal",
            data: labels.map((label) =>
              sum(
                payments
                  .filter((p) => p.date.startsWith(label))
                  .map((p) => p.scheduledPrincipal),
              ),
            ),
          },
          {
            name: "Interest",
            data: labels.map((label) =>
              sum(
                payments
                  .filter((p) => p.date.startsWith(label))
                  .map((p) => p.interest),
              ),
            ),
          },
          {
            name: "Extra principal",
            data: labels.map((label) =>
              sum(
                (analysis.housing?.months ?? payments)
                  .filter((p) => p.date.startsWith(label))
                  .map((p) => p.extraPrincipal),
              ),
            ),
          },
          {
            name: "Escrow",
            data: labels.map((label) =>
              sum(
                (analysis.housing?.months ?? [])
                  .filter(
                    (p) =>
                      p.date.startsWith(label) && p.principalAndInterest > 0,
                  )
                  .map((p) => p.escrow),
              ),
            ),
          },
        ]
      : [
          {
            name: "Standard interest",
            data: dates.map((date) => interestAt(baseline, date)),
          },
          {
            name: mode === "Lump sums" ? "Full plan interest" : "With extras",
            data: dates.map((date) => interestAt(accelerated, date)),
          },
          ...(mode === "Lump sums" && monthlyOnly
            ? [
                {
                  name: "Recurring extra only",
                  data: dates.map((date) =>
                    interestAt(monthlyOnly.accelerated, date),
                  ),
                },
              ]
            : mode === "Interest"
              ? [
                  {
                    name: "Interest avoided",
                    data: dates.map((date) =>
                      sum([
                        interestAt(baseline, date),
                        -interestAt(accelerated, date),
                      ]),
                    ),
                  },
                ]
              : []),
        ];
  const [point, setPoint] = useState("");
  const selected = labels.includes(point) ? point : labels.at(-1);
  const chartVisible =
    mode === "Interest" || mode === "Payment breakdown" || mode === "Lump sums";
  const payoffAt = (schedule: MortgageSchedule, percent: number) =>
    percent === 100
      ? schedule.payoffDate
      : (schedule.payments.find(
          (payment) =>
            payment.balance <=
            input.loan.balance * (1 - percent / 100) + 0.00001,
        )?.date ?? "—");

  return (
    <details className="panel planning-panel mortgage-graph-options">
      <summary>Explore more mortgage graphs</summary>
      <div className="planning-actions graph-tabs">
        {views.map((view) => (
          <button
            key={view}
            type="button"
            className="secondary-button"
            aria-pressed={view === mode}
            onClick={() => {
              setMode(view);
              setPoint("");
              setError("");
            }}
          >
            {view}
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {mode === "Payment breakdown" && (
        <label className="planning-field">
          Period
          <select
            value={year}
            onChange={(event) => setYear(event.target.value)}
          >
            <option value="all">Annual totals</option>
            {years.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      )}
      {chartVisible && (
        <>
          <Chart
            key={mode}
            label={mode}
            className="cashflow-chart"
            option={{
              color: [colors.income, colors.expense, "#a781db", "#cb8c39"],
              aria: { enabled: true },
              tooltip: {
                trigger: "axis",
                valueFormatter: (value: unknown) => usd(Number(value)),
              },
              legend: { textStyle: { color: colors.tooltipText }, bottom: 0 },
              grid: {
                left: 16,
                right: 24,
                top: 22,
                bottom: 56,
                containLabel: true,
              },
              xAxis: {
                type: "category",
                data: labels,
                axisLabel: { hideOverlap: true },
              },
              yAxis: {
                type: "value",
                axisLabel: {
                  formatter: (value: unknown) => money(Number(value)),
                },
              },
              series: chartSeries.map((series) => ({
                ...series,
                type: "line",
                showSymbol: labels.length < 20,
              })),
            }}
          />
          <label className="planning-field">
            Read chart values for
            <select
              value={selected ?? ""}
              onChange={(event) => setPoint(event.target.value)}
            >
              {labels.map((label) => (
                <option key={label}>{label}</option>
              ))}
            </select>
          </label>
          <ul className="planning-milestones">
            {chartSeries.map((series) => (
              <li key={series.name}>
                <span>{series.name}</span>
                <strong>
                  {selected ? usd(series.data[labels.indexOf(selected)]) : "—"}
                </strong>
              </li>
            ))}
          </ul>
        </>
      )}
      {mode === "Lump sums" && (
        <>
          <p>
            Recurring extra only uses the regular extra amount. The full plan
            includes dated payments and any monthly overrides.
          </p>
          {monthlyOnly && (
            <p>
              Estimated interest difference between the recurring-only and full
              plans:{" "}
              <strong>
                {usd(
                  sum([
                    monthlyOnly.accelerated.interest,
                    -accelerated.interest,
                  ]),
                )}
              </strong>
              .
            </p>
          )}
        </>
      )}
      {mode === "Milestones" && (
        <div className="planning-scroll">
          <table>
            <thead>
              <tr>
                <th>Principal repaid</th>
                <th>Standard</th>
                <th>With extras</th>
              </tr>
            </thead>
            <tbody>
              {milestones.map((percent) => (
                <tr key={percent}>
                  <th scope="row">{percent}%</th>
                  <td>{payoffAt(baseline, percent)}</td>
                  <td>{payoffAt(accelerated, percent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {mode === "Extra per month" && (
        <>
          <form
            className="planning-extra"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setError("");
              setComparison(undefined);
              try {
                setComparison(
                  await api.previewMortgage(profile, {
                    ...input,
                    scenario: {
                      ...input.scenario,
                      monthlyExtra: extra,
                      extraStartMonth: extra
                        ? input.scenario.extraStartMonth ||
                          nextPaymentMonth(input.loan.balanceDate)
                        : null,
                    },
                  }),
                );
              } catch (error) {
                setError(
                  error instanceof Error
                    ? error.message
                    : "Unable to compare scenarios.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="planning-field">
              Extra principal per month
              <input
                type="number"
                min={0}
                max={1000000}
                step=".01"
                value={extra}
                disabled={busy}
                onChange={(event) => {
                  setExtra(Number(event.target.value));
                  setComparison(undefined);
                }}
              />
            </label>
            <button className="secondary-button" disabled={busy}>
              {busy ? "Calculating…" : "Compare payoff"}
            </button>
          </form>
          <label className="planning-field">
            Adjust monthly extra
            <input
              type="range"
              min={0}
              max={Math.max(
                2000,
                Math.ceil(input.scenario.monthlyExtra),
                extra,
              )}
              step={25}
              value={extra}
              disabled={busy}
              onChange={(event) => {
                setExtra(Number(event.target.value));
                setComparison(undefined);
              }}
            />
          </label>
          <p>
            Current payoff: <strong>{accelerated.payoffDate}</strong>.{" "}
            {comparison && (
              <>
                Compared payoff:{" "}
                <strong>{comparison.accelerated.payoffDate}</strong> with{" "}
                {usd(comparison.accelerated.interest)} total interest.
              </>
            )}
          </p>
        </>
      )}
    </details>
  );
}
