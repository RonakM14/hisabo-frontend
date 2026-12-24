// URL <-> view mapping for the app shell. "budget" as a workspace view means
// "no workspace override": the primary page named by `navigation` renders.
export type RouteWorkspaceView =
  | "budget"
  | "mortgage"
  | "debt"
  | "goals"
  | "accounts"
  | "paychecks"
  | "investments"
  | "netWorth"
  | "cashFlow"
  | "reports"
  | "insights";

export type RouteView = { navigation: string; workspaceView: RouteWorkspaceView };

const routes: ReadonlyArray<readonly [path: string, view: RouteView]> = [
  ["/overview", { navigation: "overview", workspaceView: "budget" }],
  ["/budget", { navigation: "budgets", workspaceView: "budget" }],
  ["/budget/paychecks", { navigation: "budgets", workspaceView: "paychecks" }],
  ["/transactions", { navigation: "transactions", workspaceView: "budget" }],
  ["/accounts", { navigation: "accounts", workspaceView: "accounts" }],
  ["/accounts/investments", { navigation: "accounts", workspaceView: "investments" }],
  ["/accounts/net-worth", { navigation: "accounts", workspaceView: "netWorth" }],
  ["/plan/goals", { navigation: "goals", workspaceView: "goals" }],
  ["/plan/debt", { navigation: "goals", workspaceView: "debt" }],
  ["/mortgage", { navigation: "mortgage", workspaceView: "mortgage" }],
  ["/reports/cash-flow", { navigation: "overview", workspaceView: "cashFlow" }],
  ["/reports/spending", { navigation: "overview", workspaceView: "reports" }],
  ["/reports/insights", { navigation: "overview", workspaceView: "insights" }],
];

const aliases: Record<string, string> = {
  "/": "/overview",
  "/plan": "/plan/goals",
  "/plan/mortgage": "/mortgage",
  "/reports": "/reports/cash-flow",
};

export function viewToPath(navigation: string, workspaceView: string): string {
  // A workspace view other than "budget" fully determines the page.
  if (workspaceView !== "budget") {
    const match = routes.find(([, view]) => view.workspaceView === workspaceView);
    if (match) return match[0];
  }
  // Primary pages: "accounts" and "goals" always render through a workspace view.
  if (navigation === "accounts") return "/accounts";
  if (navigation === "goals") return "/plan/goals";
  if (navigation === "mortgage") return "/mortgage";
  const match = routes.find(([, view]) => view.workspaceView === "budget" && view.navigation === navigation);
  return match ? match[0] : "/overview";
}

export function pathToView(pathname: string): RouteView {
  let path = pathname.replace(/\/+$/, "") || "/";
  path = aliases[path] ?? path;
  const match = routes.find(([route]) => route === path);
  return { ...(match ? match[1] : routes[0][1]) };
}
