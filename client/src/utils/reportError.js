// Sends frontend crashes to POST /api/client-errors so they show up in the server log.
// Plain fetch on purpose: going through the axios client would fire DATA_CHANGED refreshes.
const ENDPOINT = `${import.meta.env.VITE_API_URL}/client-errors`;
const OFF = import.meta.env.VITE_USE_MOCK === 'true' || !import.meta.env.VITE_API_URL;
let sent = 0;

export function reportError(error) {
  if (OFF || sent >= 10) return; // cap per page load so a render loop can't flood the server
  sent += 1;
  const body = {
    message: String(error?.message || error || 'Unknown error').slice(0, 500),
    stack: error?.stack ? String(error.stack).slice(0, 4000) : undefined,
    url: window.location.pathname,
  };
  fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(() => {});
}
