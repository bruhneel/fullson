// One animation frame of the landing figure following the scroll: smoothed (0.3 s time constant)
// and capped at MAX_SPEED stages/second, so a big wheel tick plays out as a natural movement
// (~2 s for a full change) instead of jumping several beats at once.
export const MAX_SPEED = 0.5;

export function glideStep(shown, target, dtMs) {
  const want = (target - shown) * (1 - Math.exp(-dtMs / 300));
  const cap = (MAX_SPEED * dtMs) / 1000;
  const next = shown + Math.max(-cap, Math.min(cap, want));
  return Math.abs(target - next) < 0.0005 ? target : next;
}
