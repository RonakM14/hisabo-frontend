import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { MotionConfig } from "motion/react";
import { ThemeProvider } from "./theme";
import { startSession } from "./session";
import "./styles.css";
import "./illustrated.css";

const root = createRoot(document.getElementById("root")!);
window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
window.addEventListener("storage", event => { if (event.key === "hisabo.signout") location.reload(); });

function entry(unavailable = false) {
  return <main style={{minHeight:"100dvh",display:"grid",placeItems:"center",background:"#f4efe4",color:"#1f3a2e"}}>
    <section style={{maxWidth:420,padding:32}}>
      <h1 style={{font:"500 44px Georgia,serif"}}>Hisabo</h1>
      <p style={{lineHeight:1.6,marginBottom:28}}>{unavailable ? "Unable to reach Hisabo. Check the connection and try again." :
        location.search.includes("login=failed") ? "Google sign-in was canceled or could not be completed." :
        "Sign in to open your account ledger. Your local files stay on your device unless you choose to import them."}</p>
      <a style={{display:"inline-block",padding:"14px 22px",borderRadius:10,background:"#1f3a2e",color:"white",textDecoration:"none"}}
        href={unavailable ? "/overview" : "/api/oauth2/authorization/google"}>{unavailable ? "Retry" : "Continue with Google"}</a>
    </section>
  </main>;
}
startSession().then(ok => root.render(ok ?
  <StrictMode>
    <MotionConfig reducedMotion="user"><ThemeProvider><App /></ThemeProvider></MotionConfig>
  </StrictMode> : entry()
)).catch(() => root.render(entry(true)));
