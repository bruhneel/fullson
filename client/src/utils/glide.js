// One animation frame of the landing figure following the scroll: it tracks the scroll closely
// (0.12 s smoothing) but never faster than MAX_SPEED stages/second, so a hard flick still plays
// as movement (~0.7 s for a full change) rather than a jump.
export const MAX_SPEED = 1.5;

export function glideStep(shown, target, dtMs) {
  const want = (target - shown) * (1 - Math.exp(-dtMs / 120));
  const cap = (MAX_SPEED * dtMs) / 1000;
  const next = shown + Math.max(-cap, Math.min(cap, want));
  return Math.abs(target - next) < 0.0005 ? target : next;
}
