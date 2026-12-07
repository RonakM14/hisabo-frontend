import { useState } from "react";
import { CashflowChart, SpendingDonut } from "./Charts";
import { categoryMap, categorySpending, money, sum, visibleBudgetCategories } from "./data";
import type { BudgetCategory, MonthLedger, YearLedger } from "./types";

export default function OverviewVisuals({ ledger, month, categories, onReports }: {
  ledger: YearLedger;
  month: MonthLedger;
  categories: BudgetCategory[];
  onReports: () => void;
}) {
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const labels = categoryMap(categories);
  const rows = visibleBudgetCategories(categories, month).map(category => ({
    ...category,
    amount: categorySpending(month, category.id),
  })).filter(category => category.amount !== 0).sort((a, b) => b.amount - a.amount);
  const total = sum(rows.map(row => row.amount));
  const hovered = rows.find(row => row.id === highlighted);
  return <div className="illustrated-charts">
    <section className="panel overview-trend">
      <div className="panel-heading">
        <div><h2> Income & spending</h2><p>Six months through the selected month</p></div>
        <div className="overview-chart-heading-art"><img src="/illustrations/overview-trend.png" alt="" width="76" height="76" /><button type="button" className="text-button" onClick={onReports}>Full reports</button></div>
      </div>
      <CashflowChart ledger={ledger} month={month.number} range="six" />
    </section>
    <section className="panel overview-breakdown">
      <div className="panel-heading"><div><h2> Spending breakdown</h2><p>Selected month · refunds included</p></div><img className="overview-chart-art" src="/illustrations/overview-breakdown.png" alt="" width="76" height="76" /></div>
      <div className="illustrated-breakdown-body">
        <div className="illustrated-donut">
          <SpendingDonut month={month} categories={categories} highlighted={highlighted} onHover={setHighlighted} />
          <div className="illustrated-donut-label" aria-hidden="true"><strong>{money(hovered?.amount ?? total)}</strong><span>{hovered ? labels[hovered.id]?.label : "Net spending"}</span></div>
        </div>
        <ul className="illustrated-legend">
          {rows.map(row => <li key={row.id}>
            <button type="button" aria-label={`${row.label}: ${money(row.amount, 2)}`} aria-pressed={highlighted === row.id}
              onFocus={() => setHighlighted(row.id)} onBlur={() => setHighlighted(null)}
              onMouseEnter={() => setHighlighted(row.id)} onMouseLeave={() => setHighlighted(null)}
              onClick={() => setHighlighted(row.id)}>
              <span><i style={{ background: row.color }} />{row.label}</span><strong>{money(row.amount)}</strong>
            </button>
          </li>)}
          {!rows.length && <li>No spending recorded.</li>}
        </ul>
      </div>
      {rows.some(row => row.amount < 0) && <p className="refund-chart-note">The ring shows positive spending. The total includes refund credits.</p>}
    </section>
  </div>;
}
