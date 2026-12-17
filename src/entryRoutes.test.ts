import { describe, expect, it } from "vitest";
import { isLandingEntry, landingEntryUrl } from "./entryRoutes";

describe("public landing entry", () => {
  it("sends a root visit to welcome while preserving its options and section", () => {
    expect(isLandingEntry("/")).toBe(true);
    expect(isLandingEntry("/welcome/")).toBe(true);
    expect(landingEntryUrl("?motion=on", "#object")).toBe("/welcome/index.html?motion=on#object");
  });
  it.each(["/overview", "/budget", "/transactions", "/plan/mortgage", "/welcome/index.html"])("keeps %s independent of the root entry", path => {
    expect(isLandingEntry(path)).toBe(false);
  });
});
