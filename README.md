# VitalSync — Frontend

AI-powered personal fitness & wellness tracker (course 24CIE554). React frontend that runs
**standalone on mock data** and switches to the real Node/Express/MongoDB backend with a single env
flag. Designs come from Google Stitch (see `/design/` and `DESIGN.md`).

## Stack

React 18 · Vite · React Router v6 · Tailwind CSS v3 (light/dark) · react-hook-form + zod · Recharts ·
axios · lucide-react · react-hot-toast.

## Setup

```bash
npm install
cp .env.example .env      # then edit if needed
npm run dev               # http://localhost:5173
npm run build             # production build → dist/
npm run preview           # preview the build
```

## Environment

| Var | Meaning |
|---|---|
| `VITE_API_URL` | Base URL of the backend API (used when mocks are off). Default `http://localhost:5000/api`. |
| `VITE_USE_MOCK` | `true` → `src/api/*` returns local mock data (standalone). `false` → calls the real backend. |

**Pages never import mocks directly** — only `src/api/*` does, so flipping `VITE_USE_MOCK` needs no
component changes.

## Demo accounts (mock mode)

| Role | Email | Password |
|---|---|---|
| Male (Aarav) | `demo.male@vitalsync.app` | `Demo@1234` |
| Female (Diya) | `demo.female@vitalsync.app` | `Demo@1234` |

These match the backend seed. The gender drives the dashboard **BodyFigure**, so log in as each to see
the male/female silhouette. The login page also has one-click ♂/♀ demo buttons.

## Folder structure

```
design/            Stitch reference per page (code.html + screen.png)
public/images/body/ BodyFigure models: male-model.png / female-model.png — each a single
                    front+back anatomical render on a black background (from the Stitch
                    "Integrated Body Models" dashboard). BodyFigure shows them in a dark panel
                    with a Male/Female preview toggle.
src/
  api/       client.js (+ JWT interceptor) and one module per domain (authApi, ...)
  mocks/     demo users + in-session mock implementations
  context/   AuthContext, ThemeContext
  components/ ui/ (Button, Input, Select, Card, Modal, Table, Toggle, PillTabs, KpiCard,
             ChartCard, EmptyState, Loader), auth/, plus BodyFigure (integrated model panel)
  layouts/   PublicLayout, AppLayout
  pages/     one file per route
  schemas/   zod schemas
  hooks/     useAuth, useTheme, useFetch, ...
  utils/     helpers, options, cn
```

## Theming

`darkMode: 'class'`. Themeable tokens are CSS variables (`src/index.css`) exposed through
`tailwind.config.js`. `ThemeContext` toggles `<html class="dark">`, persists to localStorage, and
defaults to the OS preference. Dev-only component gallery (both themes): `/dev/components`.

## API contract

Auth is wired; the rest are added per module. All authenticated requests send
`Authorization: Bearer <token>`; a 401 clears the session and redirects to `/login`.

| Method | Path | Request body | Response |
|---|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password, age, gender, heightCm, weightKg, goal }` | `{ token, user }` |
| POST | `/api/auth/login` | `{ email, password }` | `{ token, user }` |
| GET | `/api/dashboard` | — | `{ nutrition, healthStats, steps, activity, progress, badges, upcoming }` |
| GET/POST | `/api/workouts` · `/api/workouts/:id` (PUT/DELETE) | `{ date, type, name, durationMin, intensity, calories, notes? }` | workout · `[workout]` |
| GET/POST | `/api/meals` · `/api/meals/:id` (PUT/DELETE) | `{ date, type, name, calories, proteinG, carbsG, fatG }` | meal · `[meal]` |
| GET/POST | `/api/water` · `/api/water/:id` (PUT/DELETE) | `{ date, amountMl }` | entry · `[entry]` |
| GET/POST | `/api/sleep` · `/api/sleep/:id` (PUT/DELETE) | `{ date, bedtime, wakeTime, durationH, quality, notes? }` | entry · `[entry]` |
| GET/POST | `/api/weight` · `/api/weight/:id` (PUT/DELETE) | `{ date, weightKg }` | entry · `[entry]` |
| GET/POST | `/api/goals` · `/api/goals/:id` (PUT/DELETE) | `{ type, title, targetValue, unit, deadline, current?, createdAt }` | goal · `[goal]` |
| PUT | `/api/users/me` | any editable subset of `{ name, email, age, gender, heightCm, weightKg, goal, dailyTargets, targetWeightKg }` | updated `user` |
| PUT | `/api/users/me/password` | `{ currentPassword, newPassword }` | `{ ok: true }` (400 if current is wrong) |
| GET | `/api/analytics/summary` | query params (see below) | `{ kpis, trend, weekly, workoutSplit, table, meta }` |
| POST | `/api/ai/chat` | `{ message, history }` | `{ reply, insights? }` |

`user` = `{ id, name, email, gender, age, heightCm, weightKg, goal, dailyTargets, targetWeightKg }`
where `dailyTargets = { waterMl, calories, sleepHours }`. `dailyTargets.waterMl` drives the Hydration
ring goal, `dailyTargets.calories` the Nutrition target, `dailyTargets.sleepHours` the Sleep target
line; `targetWeightKg` + `heightCm` drive the Weight KPI row (target line + BMI). Token stored in
`localStorage`.
All list resources: `POST` returns the created item, `PUT` the updated item, `DELETE` `{ id }`, `GET` an
array. `date` = `YYYY-MM-DD` (never future); `bedtime`/`wakeTime` = `HH:MM` 24h.

**Goals** — `type` ∈ `weight | workout_minutes | workout_sessions | calories | water | sleep | custom`.
`GET /api/goals` returns each goal enriched with computed `{ current, progress, progressReal, status }`
where `status` ∈ `in_progress | completed | overdue`. Progress is derived from the user's logs:
Weight → latest weight vs baseline/target; Water/Sleep → average over the goal period; Workout
minutes/sessions & Calories → totals since `createdAt`; Custom → the manual `current` value.

**Analytics** — `GET /api/analytics/summary` accepts `preset` (`7D|30D|90D|custom`), `from`/`to`
(`YYYY-MM-DD`, used when `preset=custom`), `category` (`all|workout|meal|water|sleep|weight`),
`workoutType` (a workout type, only when `category=workout`), and `goalStatus`
(`all|in_progress|completed|overdue`). Response:
`kpis = { goalCompletion, streak, avgSleep, avgCalories }`,
`trend = [{ date, label, value }]`, `weekly = [{ label, value }]`,
`workoutSplit = [{ name, value }]`, `table = [{ id, date, category, metric, value, unit }]`,
`meta = { label, unit, category, from, to }`. Filters are mirrored in the page's URL query string.

**AI Coach** — `POST /api/ai/chat` with the running `history` (array of `{ role, content }`) returns a
`reply` string plus optional `insights` (3 cards computed from the user's logs). Replies are derived
from the user's actual data via keyword routing (week summary, workout suggestion, goal progress,
sleep, water, fallback). Not medical advice.
