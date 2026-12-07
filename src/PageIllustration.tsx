type IllustratedPage = "budget" | "transactions" | "accounts" | "goals" | "debt" | "mortgage" | "investments" | "netWorth" | "paychecks" | "cashFlow" | "reports" | "insights";

/** Distinct artwork, shared sizing and transparent presentation. */
export default function PageIllustration({ page }: { page: IllustratedPage }) {
  return <img key={page} className="workspace-header-illustration" src={`/illustrations/page-${page}.png`} alt="" width="1536" height="1024" decoding="async" />;
}
