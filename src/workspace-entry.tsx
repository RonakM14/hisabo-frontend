import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { MotionConfig } from "motion/react";
import { ThemeProvider } from "./theme";
import { startSession } from "./session";
import "./styles.css";
import "./illustrated.css";
import "./entry.css";

const root = createRoot(document.getElementById("root")!);
window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
window.addEventListener("storage", event => { if (event.key === "hisabo.signout") location.reload(); });

function entry(unavailable = false) {
  const failed = new URLSearchParams(location.search).get("login") === "failed";
  return <main className="hisabo-entry">
    <section>
      <a className="entry-brand" href="/">hisabo<span>.</span></a>
      <h1>{unavailable ? "Connection interrupted" : "Open your ledger"}</h1>
      <p>{unavailable ? "Unable to reach Hisabo. Check your connection and try again." :
        failed ? "Google sign-in was canceled or could not be completed. Try again when you’re ready." :
        "Use your Google account to access your saved ledger. New to Hisabo? Start with an empty ledger or explore the sample dashboard."}</p>
      <a className="entry-primary" href={unavailable ? location.pathname : "/api/oauth2/authorization/google"}>
        {!unavailable && <img width="26" height="26" alt="" src="/welcome/google.svg" />}
        {unavailable ? "Retry" : "Continue with Google"}
      </a>
      <a href="/welcome/dashboard-demo/">Explore live demo</a>
      <p className="entry-note">Signing in won’t import your local XML files. <a href="/welcome/index.html#privacy">Privacy &amp; access</a></p>
    </section>
    <aside><img src="/illustrations/page-budget.png" alt="" /></aside>
  </main>;
}
startSession().then(ok => root.render(ok ?
  <StrictMode>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;450;500;550;600;650;700&family=Manrope:wght@400;500;550;600;650;700;750;800&display=swap" />
    <MotionConfig reducedMotion="user"><ThemeProvider><App /></ThemeProvider></MotionConfig>
  </StrictMode> : entry()
)).catch(() => root.render(entry(true)));
