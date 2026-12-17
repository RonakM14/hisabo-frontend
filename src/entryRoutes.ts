// The welcome document is standalone so dashboard styles and data requests do not
// load until a visitor chooses to enter their workspace.
export function isLandingEntry(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  return path === "/" || path === "/welcome";
}

export function landingEntryUrl(search = "", hash = ""): string {
  return `/welcome/index.html${search}${hash}`;
}
