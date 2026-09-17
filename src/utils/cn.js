// Tiny classname joiner — flattens, drops falsy, joins. No tailwind-merge dependency;
// keep the last-wins ordering in mind when overriding utilities. ponytail: add clsx/twMerge
// only if class conflicts actually bite.
export function cn(...parts) {
  return parts.flat(Infinity).filter(Boolean).join(' ');
}
