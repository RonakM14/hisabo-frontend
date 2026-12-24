const account = document.querySelector('#account');
async function refreshAccount() {
  let signedIn = false;
  let google = false;
  try {
    const response = await fetch('/api/session', { cache: 'no-store' });
    if (response.ok) {
      const session = await response.json();
      signedIn = session.signedIn === true;
      google = session.mode === 'google' && !signedIn;
    }
  } catch {
    // The workspace handles retry. Keep the public sample available offline from the API.
  }
  account.textContent = google ? 'Sign in' : 'Open workspace';
  document.querySelectorAll('.start').forEach(link => {
    link.href = google ? '/api/oauth2/authorization/google' : '/overview';
    link.textContent = google ? 'Continue with Google' : 'Open your workspace';
  });
}
window.addEventListener('pageshow', refreshAccount);
window.addEventListener('storage', event => {
  if (event.key === 'hisabo.signout') refreshAccount();
});

function showLinkedSection() {
  if (location.hash === '#privacy') document.querySelector('#privacy').open = true;
  if (/^#step-[123]$/.test(location.hash)) document.querySelector('.examples').open = true;
}
showLinkedSection();
window.addEventListener('hashchange', showLinkedSection);
