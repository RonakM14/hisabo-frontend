import type {
  MortgageAnalysis,
  MortgageLoan,
  MortgagePayment,
  MortgageView,
  MortgageProjectionState,
} from "./mortgage";

export interface BalancePoint {
  date: string;
  standard: number;
  extras: number;
  interestSaved: number;
}

// Join by due date and carry each schedule's last balance/interest forward after payoff.
// All money comes from the backend schedule; this view does not amortize the loan again.
export function mortgageBalancePoints(
  loan: Pick<MortgageLoan, "balanceDate" | "balance">,
  analysis: Pick<MortgageAnalysis, "baseline" | "accelerated">,
): BalancePoint[] {
  const dates = [
    ...new Set([
      loan.balanceDate,
      ...analysis.baseline.payments.map((p) => p.date),
      ...analysis.accelerated.payments.map((p) => p.date),
    ]),
  ].sort();
  function reader(payments: MortgagePayment[]) {
    const sorted = [...payments].sort((a, b) => a.date.localeCompare(b.date));
    let index = 0,
      balance = loan.balance,
      interest = 0;
    return (date: string) => {
      while (index < sorted.length && sorted[index].date <= date) {
        balance = sorted[index].balance;
        interest = sorted[index].cumulativeInterest;
        index++;
      }
      return { balance, interest };
    };
  }
  const baseline = reader(analysis.baseline.payments);
  const accelerated = reader(analysis.accelerated.payments);
  return dates.map((date) => {
    const standard = baseline(date),
      extras = accelerated(date);
    return {
      date,
      standard: standard.balance,
      extras: extras.balance,
      interestSaved:
        Math.round((standard.interest - extras.interest) * 100) / 100,
    };
  });
}

export function interpolateBalance(
  points: BalancePoint[],
  index: number,
): BalancePoint {
  const position = Math.max(0, Math.min(points.length - 1, index));
  const low = Math.floor(position),
    high = Math.ceil(position),
    fraction = position - low;
  const a = points[low],
    b = points[high];
  return {
    date: points[Math.round(position)].date,
    standard: a.standard + (b.standard - a.standard) * fraction,
    extras: a.extras + (b.extras - a.extras) * fraction,
    interestSaved:
      a.interestSaved + (b.interestSaved - a.interestSaved) * fraction,
  };
}

export interface MortgageLiabilityBalance {
  balance: number;
  balanceDate: string;
  projected: boolean;
}

// Read the saved backend projection used by Mortgage's monthly details. Never
// take the final payoff row, or recalculate interest in the net-worth view.
export function mortgageBalanceAtMonth(
  view: {
    loan: Pick<MortgageLoan, "balance" | "balanceDate"> | null;
    analysis: Pick<MortgageAnalysis, "accelerated" | "housing"> | null;
  },
  year: number,
  month: number,
): MortgageLiabilityBalance | null {
  if (!view.loan) return null;
  const statement: MortgageLiabilityBalance = { ...view.loan, projected: false };
  const end = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  const housing = view.analysis?.housing?.months.filter(row => Number.isFinite(row.balance));
  const rows = housing?.length ? housing : view.analysis?.accelerated.payments ?? [];
  const latest = rows
    .filter(row => row.date >= view.loan!.balanceDate && row.date <= end && Number.isFinite(row.balance))
    .reduce<(typeof rows)[number] | undefined>(
      (previous, row) => !previous || row.date >= previous.date ? row : previous,
      undefined,
    );
  return latest
    ? { balance: latest.balance!, balanceDate: latest.date, projected: true }
    : statement;
}

// A pending or fresh live calculation takes precedence over a saved API response,
// including one that arrives later. Never borrow another profile's projection.
export function resolveMortgageLiability(
  saved: MortgageView | null | undefined,
  live: MortgageProjectionState | null | undefined,
  profileId: string,
  year: number,
  month: number,
): MortgageLiabilityBalance | null | undefined {
  if (live?.profileId === profileId) {
    if (live.pending) return undefined;
    if (live.view) return mortgageBalanceAtMonth(live.view, year, month);
  }
  return saved === undefined ? undefined : saved === null ? null
    : mortgageBalanceAtMonth(saved, year, month);
}
