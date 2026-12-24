import { session } from "./session";
import type { Draft } from "./MortgageWorkspace";
const key = (profile: string) => `hisabo.mortgageDraft.${profile}`;
interface Recovery { revision: number; draft: Draft }
export function readMortgageDraft(profile: string): Recovery | null {
  if (session.mode === "google") return null;
  try {
    const item = JSON.parse(localStorage.getItem(key(profile)) || "null");
    if (!item || item.version !== 1 || item.profile !== profile || !Number.isInteger(item.revision)) return null;
    const d = item.draft;
    const fields = ["startDate", "balanceDate", "balance", "annualRate", "monthlyPayment", "remainingMonths", "monthlyEscrow", "monthlyExtra", "extraStartMonth"];
    if (!d || fields.some(f => typeof d[f] !== "string") || !["MONTHLY", "CANADIAN_SEMIANNUAL"].includes(d.interestConvention) || !["PAYMENT", "TERM"].includes(d.paymentMode)) return null;
    for (const field of ["oneTimePayments", "escrowChanges", "extraPrincipalOverrides"]) {
      if (!Array.isArray(d[field]) || d[field].some((p: Record<string, unknown>) => !p || typeof p.amount !== "string")) return null;
    }
    if (d.oneTimePayments.some((p: Record<string, unknown>) => typeof p.id !== "string" || typeof p.date !== "string")) return null;
    return { revision: item.revision, draft: d };
  } catch { return null; }
}
export function writeMortgageDraft(profile: string, revision: number, draft: Draft): boolean {
  if (session.mode === "google") return false;
  try { localStorage.setItem(key(profile), JSON.stringify({ version: 1, profile, revision, draft })); return true; }
  catch { return false; }
}
export function clearMortgageDraft(profile: string) {
  if (session.mode === "google") return;
  try {
    const previous = localStorage.getItem(key(profile));
    if (previous) localStorage.setItem(`${key(profile)}.last`, previous);
    localStorage.removeItem(key(profile));
  } catch { /* Keep the recoverable draft if storage is unavailable. */ }
}
