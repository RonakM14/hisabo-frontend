import { isLandingEntry, landingEntryUrl } from "./entryRoutes";

if (window.location.pathname === "/inside/compare") {
  void import("./inside/compare");
} else if (window.location.pathname === "/inside" || window.location.pathname === "/inside/") {
  void import("./inside");
} else if (window.location.pathname.replace(/\/+$/, "") === "/ledger") {
  void import("./ledger");
} else if (isLandingEntry(window.location.pathname)) {
  window.location.replace(landingEntryUrl(window.location.search, window.location.hash));
} else {
  void import("./workspace-entry");
}
