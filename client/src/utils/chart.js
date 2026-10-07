// Recharts needs literal color strings, not Tailwind classes. Neutral chrome uses the themeable
// CSS-var channels so charts follow light/dark; data series use the constant brand greens.
export const CHART = {
  green: '#2F5D3A',
  greenSoft: '#8FB39A',
  crimson: '#C0392B',
  axis: 'rgb(var(--c-muted))',
  grid: 'rgb(var(--c-ink) / 0.08)',
};

export const tooltipStyle = {
  background: 'rgb(var(--c-card))',
  border: '1px solid rgb(var(--c-ink) / 0.1)',
  borderRadius: 12,
  color: 'rgb(var(--c-ink))',
  fontSize: 12,
  boxShadow: '0 8px 24px -6px rgba(0,0,0,0.15)',
};

export const axisTick = { fill: 'rgb(var(--c-muted))', fontSize: 11 };

// Plain-text summary of a series for screen readers (charts themselves are aria-hidden).
// e.g. "Active minutes, 7 days: average 44 min, highest 66 min (Tue), lowest 0 min (Wed)."
export function describeSeries(name, rows, { x = 'label', y = 'value', unit = '' } = {}) {
  const pts = rows.filter((r) => r[y] != null);
  if (!pts.length) return `${name}: no data.`;
  const u = unit ? ` ${unit}` : '';
  const max = pts.reduce((a, b) => (b[y] > a[y] ? b : a));
  const min = pts.reduce((a, b) => (b[y] < a[y] ? b : a));
  const avg = Math.round((pts.reduce((a, r) => a + r[y], 0) / pts.length) * 10) / 10;
  return `${name}, ${pts.length} points: average ${avg}${u}, highest ${max[y]}${u} (${max[x]}), lowest ${min[y]}${u} (${min[x]}).`;
}

// "Protein 132 g, Carbs 190 g, Fat 58 g" for pie/donut charts.
export const describeParts = (name, parts, unit = '') =>
  `${name}: ${parts.map((p) => `${p.name} ${p.value}${unit ? ` ${unit}` : ''}`).join(', ')}.`;

