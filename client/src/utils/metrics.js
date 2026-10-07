// Dashboard badge strings → a fill percentage for the body outline.
// "72%" / "104% · Goal met" → 72 / 104; "8.3h" → hours vs the sleep goal; "—" → null (nothing logged).
export function toPct(value, sleepGoalH) {
  const s = String(value ?? '');
  const pct = /^\s*(\d+(?:\.\d+)?)\s*%/.exec(s);
  if (pct) return Number(pct[1]);
  const hours = /^\s*(\d+(?:\.\d+)?)\s*h/.exec(s);
  if (hours) return (Number(hours[1]) / sleepGoalH) * 100;
  return null;
}
