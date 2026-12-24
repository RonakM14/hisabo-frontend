import { afterEach, describe, expect, it, vi } from "vitest";
import { readMortgageDraft, writeMortgageDraft, clearMortgageDraft } from "./mortgageDraft";
import type { Draft } from "./MortgageWorkspace";
const draft: Draft = { startDate: "2026-10-01", balanceDate: "2026-10-01", balance: "307462.87", annualRate: "6", interestConvention: "MONTHLY", paymentMode: "PAYMENT", monthlyPayment: "2189.86", remainingMonths: "", monthlyEscrow: "675.29", monthlyExtra: "500", extraStartMonth: "2026-11", oneTimePayments: [{ id: "existing", date: "2026-12-09", amount: "1700" }, { id: "new", date: "2026-12-16", amount: "2000" }], escrowChanges: [], extraPrincipalOverrides: [] };
afterEach(() => vi.unstubAllGlobals());
function storage() {
  const values = new Map<string,string>();
  vi.stubGlobal("localStorage", { getItem: (k:string) => values.get(k) ?? null, setItem: (k:string,v:string) => values.set(k,v), removeItem: (k:string) => values.delete(k) });
  return values;
}
describe("mortgage draft recovery", () => {
  it("recovers all payments and the revision after a reload", () => {
    storage(); expect(writeMortgageDraft("home",48,draft)).toBe(true);
    expect(readMortgageDraft("home")).toEqual({ revision:48,draft });
    expect(readMortgageDraft("another-home")).toBeNull();
  });
  it("clears confirmed drafts while retaining a last recovery copy", () => {
    const values=storage(); writeMortgageDraft("home",48,draft);clearMortgageDraft("home");
    expect(readMortgageDraft("home")).toBeNull();expect(values.has("hisabo.mortgageDraft.home.last")).toBe(true);
  });
  it("ignores damaged data and reports storage failures", () => {
    const values=storage();values.set("hisabo.mortgageDraft.home","broken");expect(readMortgageDraft("home")).toBeNull();
    vi.stubGlobal("localStorage",{ setItem:()=>{throw Error("full");} });expect(writeMortgageDraft("home",48,draft)).toBe(false);
  });
});
