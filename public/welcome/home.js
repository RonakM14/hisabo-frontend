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
  account.textContent = signedIn ? 'Open dashboard' : 'Sign in';
  document.querySelectorAll('.start').forEach(link => {
    link.classList.toggle('google', google);
    link.href = google ? '/api/oauth2/authorization/google' : '/overview';
    link.textContent = google ? 'Continue with Google' : signedIn ? 'Open dashboard' : 'Open Hisabo';
  });
}
window.addEventListener('pageshow', refreshAccount);
window.addEventListener('storage', event => {
  if (event.key === 'hisabo.signout') refreshAccount();
});

const extra = document.querySelector('#extra');
function estimate() {
  const rate = 0.06 / 12;
  const monthly = 300000 * rate / (1 - (1 + rate) ** -360);
  const payment = monthly + Number(extra.value);
  const months = Math.ceil(-Math.log1p(-300000 * rate / payment) / Math.log1p(rate));
  const saved = Math.max(0, 360 - months);
  document.querySelector('#amount').textContent = '$' + Number(extra.value).toLocaleString('en-US');
  extra.setAttribute('aria-valuetext', extra.value + ' dollars per month');
  document.querySelector('output').textContent = saved
    ? 'Estimated payoff · ' + saved + ' months earlier'
    : 'Estimated payoff · 30 years';
}
extra.addEventListener('input', estimate);
estimate();

const toggle = document.querySelector('#motion');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const preview = document.querySelector('.preview');
let paused = preference.matches;
function draw() {
  const progress = Math.max(0, Math.min(1, preview.getBoundingClientRect().top / innerHeight));
  document.body.style.setProperty('--shift', paused ? '0px' : Math.min(scrollY, 700) * .085 + 'px');
  preview.style.setProperty('--zoom', paused ? 1 : 1 - progress * .095);
}
function updateMotion() {
  toggle.hidden = false;
  toggle.textContent = paused ? 'Enable motion' : 'Pause motion';
  document.body.classList.toggle('still', paused);
  if (paused) window.removeEventListener('scroll', draw);
  else window.addEventListener('scroll', draw, { passive: true });
  draw();
}
toggle.onclick = () => { paused = !paused; updateMotion(); };
preference.onchange = () => { paused = preference.matches; updateMotion(); };
window.addEventListener('resize', draw);
updateMotion();
