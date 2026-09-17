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
