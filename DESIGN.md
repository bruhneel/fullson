# VitalSync — Design System

Extracted from the Google Stitch project **"VitalSync Fitness Dashboard"** (read-only source of
truth). All screen references live in `/design/<page>/` (`code.html` + `screen.png`). Tokens are
implemented in `tailwind.config.js`; **components consume tokens only, never raw hex.**

Brand: *mindful vitality, clinical precision, holistic well-being.* Minimalism + tactile modernism —
warm mineral neutrals, botanical greens, pill geometry, spacious cards, quiet utility.

## Colors

| Token | Hex | Role |
|---|---|---|
| `canvas` | `#E6E7E3` | App background — warm mineral grey, zero elevation |
| `card` | `#F1F2EF` | Lifted card surface |
| `primary` | `#2F5D3A` | Brand green — active metrics, focal points, input focus border |
| `primary-dark` | `#1E4327` | Deep forest — primary button fill, bold type, active nav text |
| `primary-deep` | `#244C2E` | Alt deep forest — avatar background |
| `sage` | `#8FB39A` | Secondary sage — passive indicators, secondary-button hover |
| `sage-soft` | `#D6E3D8` | Active chip bg, soft progress fill |
| `sage-mist` | `#E2ECE5` | Input bg, 40px icon buttons, AI message bubbles, gauge track |
| `ink` | `#1C1C1C` | Primary text / headings (near-black) |
| `muted` | `#6B7280` | Secondary meta, unit labels, chart axes, inactive states |
| `danger` | `#E5484D` | Alerts, notification dot, badge counters (restraint only) |
| `body` / `body-light` | `#C0392B` / `#E57373` | Red anatomical dashboard figure tones (figure is an image asset; tokens tint metric dots/badges) |

## Dark theme

`darkMode: 'class'` — `ThemeContext` toggles `.dark` on `<html>`, persists to
`localStorage['vitalsync_theme']`, and defaults to the OS `prefers-color-scheme`. Themeable tokens are
CSS variables (RGB channels) in `src/index.css`, exposed as `rgb(var(--x) / <alpha-value>)`, so opacity
utilities and `border-ink/10` **auto-invert**. Brand greens + `danger` stay constant.

| Token | Light | Dark | Notes |
|---|---|---|---|
| `canvas` | `#E6E7E3` | `#131614` | app background |
| `card` | `#F1F2EF` | `#1D231F` | card surface |
| `ink` | `#1C1C1C` | `#E7E9E4` | text; borders via `ink/6–10` invert automatically |
| `muted` | `#6B7280` | `#9BA39C` | meta/units/axes |
| `accent` | `#1E4327` | `#A0D3A7` | green text/icons **on** surfaces (active nav, icon buttons) — readable both |
| `sage-soft` | `#D6E3D8` | `#2E3B31` | active chip / nav bg |
| `sage-mist` | `#E2ECE5` | `#222923` | input bg, icon buttons, bubbles |
| `on-primary` | `#F1F2EF` | `#F1F2EF` | text/icons **on** green fills — constant light |

Constant (both themes): `primary` `#2F5D3A`, `primary-dark` `#1E4327`, `primary-deep` `#244C2E`,
`sage` `#8FB39A`, `danger` `#E5484D`, `body`/`body-light` reds. Rule of thumb: **green fill → use
`text-on-primary`; green text on a surface → use `text-accent`.** Preview every component in both themes
at `/dev/components` (dev-only route).

## Typography

Two families. **Manrope** = display, headings, card titles, metric numbers. **Inter** = body copy,
labels, tables, compact UI. Metric displays and tables use tabular figures (`font-feature-settings:"tnum"`).

| Token | Size / Line / Tracking / Weight | Use |
|---|---|---|
| `display` | 44 / 52 / -0.03em / 700 | Hero, landing |
| `headline-lg` | 32 / 40 / -0.02em / 600 | Page titles (26/34 on mobile) |
| `headline-md` | 24 / 32 / -0.015em / 600 | Section headers |
| `headline-sm` | 20 / 28 / -0.01em / 600 | Card titles |
| `metric-xl` | 36 / 44 / -0.03em / 700 | Big vital numbers |
| `body-lg` | 16 / 24 / -0.005em / 400 | Lead body |
| `body-md` | 14 / 20 / 400 | Default body |
| `body-sm` | 13 / 18 / 400 | Captions |
| `label-md` | 14 / 20 / 0.01em / 500 | Form labels, nav |
| `label-sm` | 12 / 16 / 0.02em / 500 | Chips, meta |
| `label-xs` | 11 / 14 / 0.04em / 600 | Eyebrow/caps labels |

Load via Google Fonts (`index.html`): Manrope 600/700, Inter 400/500/600.

## Radius

`sm` 8px (nested mini-cards) · `DEFAULT` 16px · **`card` 24px** (structural cards, 20–24px range) ·
`lg` 32px · `xl` 48px · **`full` 9999px** — all interactive controls (buttons, inputs, chips, nav
pills), avatars are perfect circles.

## Elevation (shadows)

Tonal layering + soft ambient shadows, no harsh drops.

- `shadow-card` — resting card: `0 4px 20px -2px rgba(36,76,46,.04), 0 2px 6px -1px rgba(0,0,0,.02)` + `1px` border `rgba(28,28,28,.04)`
- `shadow-card-hover` — hover, lift `-2px` Y
- `shadow-modal` — modals, floating bars (`z-50`)
- Active insets (sliders/wells): background shift to `sage-mist`/`sage-soft`, no inner shadow

## Spacing & layout

4px/8px baseline. `space-xs` 4 · `sm` 8 · `md` 16 · `lg` 24 · `xl` 32 · `2xl` 48.
`gutter` 24px inter-card. Container `max-w-app` = **1440px**.

- **Desktop ≥1024px**: 12-col, 24px gutters, 32px margins, card padding 24–32px.
- **Tablet 768–1023px**: 8-col, 16px gutters, 24px margins; nav collapses.
- **Mobile <768px**: 4-col, 16px margins; full-width cards; bottom pill nav.

## Key components (from Stitch)

- **Top nav bar** — `card` bg, 72px tall, brand pulse logo (`primary`) + Manrope 18px title; center
  pills (Overview, Workouts, Nutrition, Sleep, Analytics, AI Coach): inactive `muted` on transparent,
  **active `primary-dark` text on `sage-soft`**, 150ms. Right: `sage-mist` search pill, 40px `sage-mist`
  notification button with `danger` dot, 40px `primary-deep` avatar with cream initials.
- **Buttons** — Primary: `primary-dark` fill, `card` text, 44px, pill, hover `primary`, active scale .98.
  Secondary: `sage-soft` bg / `primary-dark` text, hover `sage`. Ghost: transparent, hover `sage`/15%.
- **Chips/filter pills** — 32px, pill, `1px` border. Inactive `card`/`muted`; selected `primary` fill/`card` text.
- **Cards** — `card` bg, `rounded-card`, 24px padding, `shadow-card`. Manrope 18px header with right-aligned action.
- **Inputs** — 44px, pill, `sage-mist` bg, `1px` transparent border; focus → `card` bg, `1.5px primary`
  border, `3px` `ring-focus`. Inline validation errors in `danger`.
- **Checkboxes** 20px / 6px radius, `primary` fill + white tick. **Radios** 20px, `2px sage` border,
  selected `primary` ring + 8px dot.
- **Biometric ring/gauge** — `sage-mist` track, `primary` rounded stroke.
- **AI Coach bubble** — `sage-mist`, 20px radius, distinctive 6px lead corner, `primary-dark` accents.

## Screen → route map

| Route | `/design/` folder |
|---|---|
| `/` | landing |
| `/login` | login |
| `/register` | register |
| `/dashboard` | dashboard *(red anatomical body variant)* |
| `/log/workouts` | workouts |
| `/log/workouts/new` | session-start · session-log-cardio |
| `/log/workouts/active` | active-workout |
| `/log/nutrition` | meals |
| `/log/water` | water *(screen.png authoritative — Stitch mis-links its HTML)* |
| `/log/sleep` | sleep |
| `/body` | weight |
| `/goals` | goals |
| `/analytics` | analytics |
| `/ai-coach` | ai-coach · ai-coach-program |
| `/profile` | profile |
| `*` | not-found |
