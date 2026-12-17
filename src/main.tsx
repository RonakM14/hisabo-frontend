import { isLandingEntry, landingEntryUrl } from "./entryRoutes";

if (isLandingEntry(window.location.pathname)) {
  window.location.replace(landingEntryUrl(window.location.search, window.location.hash));
} else {
  void import("./workspace-entry");
}
