// Display helpers.
export function fmtDate(iso, opts = { month: 'short', day: 'numeric' }) {
  if (!iso) return '';
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', opts);
}

export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
