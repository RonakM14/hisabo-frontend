import { describe, expect, it } from "vitest";
import { interpolateBalance, mortgageBalancePoints, mortgageBalanceAtMonth, resolveMortgageLiability } from "./mortgageBalance";
import type { MortgagePayment, MortgageSchedule, MortgageView } from "./mortgage";

function schedule(rows: [string, number, number][]): MortgageSchedule {
  const payments: MortgagePayment[] = rows.map(
    ([date, balance, cumulativeInterest], i) => ({
      number: i + 1,
      date,
      balance,
      cumulativeInterest,
      openingBalance: 0,
      payment: 0,
      interest: 0,
      scheduledPrincipal: 0,
      extraPrincipal: 0,
    }),
  );
  return {
    months: rows.length,
    payoffDate: rows.at(-1)?.[0] ?? "2028-01-31",
    interest: rows.at(-1)?.[2] ?? 0,
    totalPaid: 0,
    extraPrincipal: 0,
    payments,
  };
}
const loan = { balance: 1000, balanceDate: "2028-01-31" };
const baseline = schedule([
  ["2028-02-29", 700, 10],
  ["2028-03-31", 350, 17],
  ["2028-04-30", 0, 20.5],
]);
const accelerated = schedule([
  ["2028-02-29", 450, 10],
  ["2028-03-31", 0, 14.5],
]);

describe("mortgage balance comparison", () => {
  it("starts at the statement balance and retains backend month-end due dates", () => {
    const points = mortgageBalancePoints(loan, { baseline, accelerated });
    expect(points[0]).toEqual({
      date: "2028-01-31",
      standard: 1000,
      extras: 1000,
      interestSaved: 0,
    });
    expect(points.map((p) => p.date)).toEqual([
      "2028-01-31",
      "2028-02-29",
      "2028-03-31",
      "2028-04-30",
    ]);
    expect(points[2].interestSaved).toBe(2.5);
  });
  it("keeps paid-off principal at zero and retains interest already paid until the standard loan ends", () => {
    const points = mortgageBalancePoints(loan, { baseline, accelerated });
    expect(points.at(-1)).toEqual({
      date: "2028-04-30",
      standard: 0,
      extras: 0,
      interestSaved: 6,
    });
    expect(points.at(-1)?.interestSaved).toBeCloseTo(
      baseline.interest - accelerated.interest,
      2,
    );
  });
  it("shows identical paths and no savings when no extras are paid", () => {
    for (const point of mortgageBalancePoints(loan, {
      baseline,
      accelerated: baseline,
    })) {
      expect(point.extras).toBe(point.standard);
      expect(point.interestSaved).toBe(0);
    }
  });
  it("preserves the balance and zero interest when there are no payment rows", () => {
    expect(
      mortgageBalancePoints(loan, {
        baseline: schedule([]),
        accelerated: schedule([]),
      }),
    ).toEqual([
      {
        date: loan.balanceDate,
        standard: 1000,
        extras: 1000,
        interestSaved: 0,
      },
    ]);
  });
  it("aligns hover values between the same two payment dates and clamps chart edges", () => {
    const points = mortgageBalancePoints(loan, { baseline, accelerated });
    expect(interpolateBalance(points, 1.5)).toEqual({
      date: "2028-03-31",
      standard: 525,
      extras: 225,
      interestSaved: 1.25,
    });
    expect(interpolateBalance(points, -10)).toEqual(points[0]);
    expect(interpolateBalance(points, 100)).toEqual(points.at(-1));
  });
});

// Net-worth liabilities must follow the saved monthly projection, not the
// original statement or a future payoff balance.
describe("mortgage liability for net worth", () => {
  const saved = {
    loan: { balance: 307462.87, balanceDate: "2026-10-01" },
    analysis: {
      accelerated: schedule([
        ["2026-10-28", 297462.87, 0],
        ["2026-11-30", 288415.14, 1000],
        ["2026-12-31", 281617.57, 2000],
        ["2027-01-31", 280500, 3000],
      ]),
    },
  };
  it("uses December's updated balance including extras and excludes future payments", () => {
    expect(mortgageBalanceAtMonth(saved, 2026, 12)).toEqual({
      balance: 281617.57, balanceDate: "2026-12-31", projected: true,
    });
  });
  it("tracks the selected month and includes dated principal in the starting month", () => {
    expect(mortgageBalanceAtMonth(saved, 2026, 10)?.balance).toBe(297462.87);
    expect(mortgageBalanceAtMonth(saved, 2026, 11)?.balance).toBe(288415.14);
  });
  it("uses the monthly table balance when supplied, including a paid-off zero", () => {
    const view = { ...saved, analysis: { ...saved.analysis, housing: {
      months: [{ date: "2026-12-31", balance: 0, principalAndInterest: 0,
        extraPrincipal: 0, escrow: 0, totalPayment: 0, escrowSourceMonth: null, escrowScope: null }],
      years: [], escrowTotal: 0, totalPayments: 0,
    } } };
    expect(mortgageBalanceAtMonth(view, 2026, 12)?.balance).toBe(0);
  });
  it("falls back to the dated statement when no applicable projection exists", () => {
    expect(mortgageBalanceAtMonth({ ...saved, analysis: null }, 2026, 12)).toEqual({
      ...saved.loan, projected: false,
    });
    expect(mortgageBalanceAtMonth(saved, 2026, 9)?.balanceDate).toBe("2026-10-01");
    expect(mortgageBalanceAtMonth({ loan: null, analysis: null }, 2026, 12)).toBeNull();
  });
});

describe("live mortgage updates across views", () => {
  function viewWithBalance(balance: number): MortgageView {
    const accelerated = schedule([["2026-12-31", balance, 2000], ["2027-01-31", balance - 500, 3000]]);
    return {
      revision: 1,
      loan: { balance: 307462.87, balanceDate: "2026-10-01", startDate: "2026-10-01", annualRate: 5.75,
        interestConvention: "MONTHLY", paymentMode: "PAYMENT", monthlyPayment: 2189.86, remainingMonths: null, monthlyEscrow: 675.29 },
      scenario: { monthlyExtra: 500, extraStartMonth: "2026-11", oneTimeExtra: 0, oneTimeMonth: null },
      improvements: [], fileName: "test.xlsx", workbookWarning: null,
      analysis: { baseline: accelerated, accelerated, monthlyPayment: 2189.86, monthlyHousingPayment: 2865.15,
        interestSaved: 0, monthsSaved: 0, improvementTotal: 0, notes: [], housing: {
          months: [{ date: "2026-12-31", balance, principalAndInterest: 2189.86, extraPrincipal: 6200,
            escrow: 675.29, totalPayment: 9065.15, escrowSourceMonth: null, escrowScope: null }],
          years: [], escrowTotal: 0, totalPayments: 0,
        } },
    };
  }
  const saved = viewWithBalance(281617.57);
  it("immediately follows an extra $2,000 in the mortgage calculation without requiring a save", () => {
    const live = { profileId: "home", view: viewWithBalance(279617.57), pending: false, unsaved: true };
    expect(resolveMortgageLiability(saved, live, "home", 2026, 12)?.balance).toBe(279617.57);
    expect(resolveMortgageLiability(saved, { ...live, view: viewWithBalance(278617.57) }, "home", 2026, 12)?.balance).toBe(278617.57);
  });
  it("does not replace a fresh preview with a stale saved response", () => {
    const live = { profileId: "home", view: viewWithBalance(279617.57), pending: false, unsaved: true };
    expect(resolveMortgageLiability(viewWithBalance(300000), live, "home", 2026, 12)?.balance).toBe(279617.57);
  });
  it("hides the stale liability while the changed payment is being calculated", () => {
    expect(resolveMortgageLiability(saved, { profileId: "home", view: null, pending: true, unsaved: true }, "home", 2026, 12)).toBeUndefined();
  });
  it("never leaks a different profile's preview into liabilities", () => {
    expect(resolveMortgageLiability(saved, { profileId: "other", view: viewWithBalance(100), pending: false, unsaved: true }, "home", 2026, 12)?.balance).toBe(281617.57);
  });
  it("reads the saved projection when no live mortgage view is available", () => {
    expect(resolveMortgageLiability(saved, null, "home", 2026, 12)?.balance).toBe(281617.57);
  });
});
