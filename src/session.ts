type Session = { mode: "xml" | "postgres" | "google"; signedIn: boolean; csrf?: string };
export let session: Session = { mode: "xml", signedIn: false };

export async function startSession() {
  const response = await fetch("/api/session", { cache: "no-store" });
  if (!response.ok) throw new Error("Session check failed");
  session = await response.json();
  return session.signedIn;
}

export async function apiFetch(url: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  if (session.csrf && options.method && options.method !== "GET")
    headers.set("X-CSRF-TOKEN", session.csrf);
  const response = await fetch(url, { ...options, headers, cache: "no-store" });
  if (session.mode === "google" && (response.status === 401 || response.status === 403))
    window.location.replace("/overview");
  return response;
}

export async function logout() {
  const response = await apiFetch("/api/logout", { method: "POST" });
  if (!response.ok) { window.alert("Sign out failed. Please retry."); return; }
  localStorage.removeItem("hisabo.activeProfile");
  localStorage.setItem("hisabo.signout", Date.now().toString());
  window.location.replace("/overview");
}
