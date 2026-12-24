import { describe, expect, it } from "vitest";
import { pathToView, viewToPath } from "./routes";
import type { RouteWorkspaceView } from "./routes";

const table: Array<[string, string, RouteWorkspaceView]> = [
  ["/overview", "overview", "budget"],
  ["/budget", "budgets", "budget"],
  ["/budget/paychecks", "budgets", "paychecks"],
  ["/transactions", "transactions", "budget"],
  ["/accounts", "accounts", "accounts"],
  ["/accounts/investments", "accounts", "investments"],
  ["/accounts/net-worth", "accounts", "netWorth"],
  ["/plan/goals", "goals", "goals"],
  ["/plan/debt", "goals", "debt"],
  ["/mortgage", "mortgage", "mortgage"],
  ["/reports/cash-flow", "overview", "cashFlow"],
  ["/reports/spending", "overview", "reports"],
  ["/reports/insights", "overview", "insights"],
];

describe("routes", () => {
  it.each(table)("pathToView(%s) -> %s / %s", (path, navigation, workspaceView) => {
    expect(pathToView(path)).toEqual({ navigation, workspaceView });
  });

  it.each(table)("viewToPath -> %s from %s / %s", (path, navigation, workspaceView) => {
    expect(viewToPath(navigation, workspaceView)).toBe(path);
  });

  it.each(table)("round-trips %s", (path) => {
    const view = pathToView(path);
    expect(viewToPath(view.navigation, view.workspaceView)).toBe(path);
  });

  it("accepts section aliases", () => {
    expect(pathToView("/plan")).toEqual({ navigation: "goals", workspaceView: "goals" });
    expect(pathToView("/reports")).toEqual({ navigation: "overview", workspaceView: "cashFlow" });
  });

  it("keeps old mortgage links working under the separate destination", () => {
    expect(pathToView("/plan/mortgage")).toEqual({ navigation: "mortgage", workspaceView: "mortgage" });
    expect(pathToView("/plan/mortgage/")).toEqual({ navigation: "mortgage", workspaceView: "mortgage" });
    expect(viewToPath("mortgage", "budget")).toBe("/mortgage");
    expect(viewToPath("goals", "mortgage")).toBe("/mortgage");
  });

  it("accepts trailing slashes", () => {
    expect(pathToView("/budget/")).toEqual({ navigation: "budgets", workspaceView: "budget" });
    expect(pathToView("/accounts/net-worth/")).toEqual({ navigation: "accounts", workspaceView: "netWorth" });
    expect(pathToView("/plan/")).toEqual({ navigation: "goals", workspaceView: "goals" });
    expect(pathToView("//")).toEqual({ navigation: "overview", workspaceView: "budget" });
  });

  it("falls back to the overview for unknown paths", () => {
    expect(pathToView("/nope")).toEqual({ navigation: "overview", workspaceView: "budget" });
    expect(pathToView("/accounts/unknown")).toEqual({ navigation: "overview", workspaceView: "budget" });
    expect(pathToView("")).toEqual({ navigation: "overview", workspaceView: "budget" });
  });

  it("routes a primary id that the app only shows through a workspace view", () => {
    // navigate("accounts") / navigate("goals") never set `navigation`, so the
    // workspace view decides; the primary id alone still maps to the same page.
    expect(viewToPath("accounts", "budget")).toBe("/accounts");
    expect(viewToPath("goals", "budget")).toBe("/plan/goals");
    expect(viewToPath("overview", "goals")).toBe("/plan/goals");
    expect(viewToPath("unknown", "budget")).toBe("/overview");
  });
});
