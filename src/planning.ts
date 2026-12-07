export type Debt = {
  id: string;
  name: string;
  type: string;
  balance: number;
  rate: number;
  minimum: number;
};
export type Movement = { id: string; date: string; amount: number };
export type Goal = {
  id: string;
  name: string;
  target: number;
  starting: number;
  deadline: string | null;
  archived: boolean;
  movements: Movement[];
};
export type FinanceEntryType =
  | "INVESTMENT"
  | "ASSET"
  | "LIABILITY"
  | "PAYCHECK"
  | "BILL";
export type FinanceEntry = {
  id: string;
  type: FinanceEntryType;
  name: string;
  amount: number;
  cost: number | null;
  date: string | null;
};
export type FinancePlan = {
  openingBalance: number;
  forecastStart?: string | null;
  forecastEnd?: string | null;
  entries: FinanceEntry[];
};
export type Plan = {
  revision: number;
  extra: number;
  debts: Debt[];
  goals: Goal[];
  finance?: FinancePlan | null;
  workspace?: Workspace | null;
};
export type Strategy = "avalanche" | "snowball" | "listed";

const cents = (value: number) => Math.round(value * 100);
export function debtProjection(
  debts: Debt[],
  extra: number,
  strategy: Strategy,
) {
  const accounts = debts
    .filter((d) => d.balance > 0)
    .map((d) => ({ ...d, left: cents(d.balance), paidMonth: 0 }));
  const budget = accounts.reduce(
    (sum, d) => sum + cents(d.minimum),
    cents(extra),
  );
  let interest = 0,
    month = 0;
  const remaining = () => accounts.some((d) => d.left > 0);
  while (remaining() && month < 600) {
    month++;
    let available = budget;
    for (const d of accounts) {
      if (!d.left) continue;
      const charge = Math.round((d.left * d.rate) / 1200);
      interest += charge;
      d.left += charge;
      const payment = Math.min(d.left, cents(d.minimum));
      d.left -= payment;
      available -= payment;
      if (!d.left) d.paidMonth = month;
    }
    const priority = accounts.filter((d) => d.left > 0);
    if (strategy === "avalanche")
      priority.sort((a, b) => b.rate - a.rate || a.balance - b.balance);
    if (strategy === "snowball")
      priority.sort((a, b) => a.balance - b.balance || b.rate - a.rate);
    for (const d of priority) {
      const payment = Math.min(d.left, available);
      d.left -= payment;
      available -= payment;
      if (!d.left) d.paidMonth = month;
      if (!available) break;
    }
  }
  return {
    months: remaining() ? null : month,
    interest: remaining() ? null : interest / 100,
    budget: budget / 100,
    milestones: accounts
      .filter((d) => d.paidMonth)
      .sort((a, b) => a.paidMonth - b.paidMonth),
  };
}

export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function goalProgress(goal: Goal, today: string) {
  const saved =
    (cents(goal.starting) +
      goal.movements.reduce((sum, m) => sum + cents(m.amount), 0)) /
    100;
  const remaining = Math.max(0, cents(goal.target) - cents(saved));
  const deadline = goal.deadline;
  const monthCount =
    deadline && deadline >= today
      ? (Number(deadline.slice(0, 4)) - Number(today.slice(0, 4))) * 12 +
        Number(deadline.slice(5, 7)) -
        Number(today.slice(5, 7)) +
        1
      : null;
  return {
    saved,
    remaining: remaining / 100,
    percent: Math.min(100, (saved / goal.target) * 100),
    monthly: monthCount ? Math.ceil(remaining / monthCount) / 100 : null,
  };
}

export type AccountKind =
  | "CHECKING"
  | "SAVINGS"
  | "CASH"
  | "CREDIT"
  | "LOAN"
  | "INVESTMENT";
export type ManualAccount = {
  id: string;
  type: AccountKind;
  name: string;
  institution: string;
  opening: number;
  archived: boolean;
};
export type AccountActivity = {
  id: string;
  account: string;
  destination: string | null;
  date: string;
  note: string;
  amount: number;
};
export type IncomeSource = { id: string; name: string; amount: number };
export type Workspace = {
  accounts: ManualAccount[];
  activity: AccountActivity[];
  income: Record<string, IncomeSource[]>;
  hiddenCards: string[];
};
