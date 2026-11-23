# VitalSync

AI-powered personal fitness & wellness tracker (course 24CIE554). Monorepo: a React frontend
(`/client`) that runs **standalone on mock data** or against the Node/Express/MongoDB API (`/server`)
with a single env flag. Designs come from Google Stitch (see `/design/` and `DESIGN.md`).

```
client/   Vite + React app (this README's "Frontend" sections)
server/   Express 5 + Mongoose API (see "Backend")
design/   Stitch references per screen
```

## Stack

**Client:** React 18 · Vite · React Router v6 · Tailwind CSS v3 (light/dark) · react-hook-form + zod ·
Recharts · axios · lucide-react · react-hot-toast.
**Server:** Node 20+ · Express 5 (ESM) · MongoDB Atlas via Mongoose 8 · bcryptjs · jsonwebtoken · zod ·
cors · helmet · morgan · express-rate-limit · dotenv.

## Setup

```bash
npm run install:all                 # root (concurrently) + client + server deps
cp client/.env.example client/.env  # VITE_USE_MOCK=true runs the client offline
cp server/.env.example server/.env  # fill MONGO_URI, JWT_SECRET, GEMINI_API_KEY
npm run dev                         # client :5173 + server :5000 together
npm run dev:client                  # client only
npm run dev:server                  # server only (node --watch)
npm run seed                        # wipe + reseed the demo accounts (server)
npm run build                       # production client build → client/dist/
```

## Environment

**client/.env**

| Var | Meaning |
|---|---|
| `VITE_API_URL` | Base URL of the backend API (used when mocks are off). Default `http://localhost:5000/api`. |
| `VITE_USE_MOCK` | `true` → `src/api/*` returns local mock data (standalone). `false` → calls the real backend. |

**server/.env** (see `server/.env.example`)

| Var | Meaning |
|---|---|
| `PORT` | API port (default `5000`) |
| `MONGO_URI` | MongoDB Atlas connection string — **required** |
| `JWT_SECRET` · `JWT_EXPIRES_IN` | Token signing secret (64-char hex) and lifetime (`7d`) — **required** |
| `CLIENT_URL` | The only CORS origin allowed (`http://localhost:5173`) |
| `GEMINI_API_KEY` · `GEMINI_MODEL` | Google Gemini for the AI Coach (`gemini-3.5-flash-lite`) |

`server/src/config/env.js` exits at startup if a required var is missing.

**Pages never import mocks directly** — only `client/src/api/*` does, so flipping `VITE_USE_MOCK` needs no
component changes. The mocks stay as an offline fallback for demos without a server.

## Backend

```
server/src/
  config/       env.js (validates env), db.js (Mongoose connect)
  models/       User (+ Exercise, Routine, Session, Meal, Water, Sleep, Weight, Goal — later steps)
  routes/       health, auth (+ users, exercises, routines, sessions, meals, water, sleep, weight, goals, analytics, ai)
  controllers/  one per route file
  services/     dashboardService, analyticsService, goalProgressService, aiContextService, aiService
  middleware/   auth.js (protect + signToken), validate.js (zod), errorHandler.js, notFound.js
  validators/   zod schemas mirroring client/src/schemas/*
  utils/        asyncHandler, httpError
  seed/         seed.js
  app.js, server.js
```

Conventions: passwords hashed (bcrypt) and never returned (`select: false`); errors are always
`{ message }` plus `errors[]` for validation (400/401/404/409/500, stack only in development); every
record is scoped to the authenticated user (another user's id → 404); auth routes rate-limited
(20 / 15 min); CORS allows only `CLIENT_URL`. All weights are stored in kg.

**Implemented so far:** `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`,
`GET /api/auth/me`, `PUT /api/users/me`, `PUT /api/users/me/password`, `GET /api/exercises[?search&muscle&equipment]`,
`GET /api/exercises/:id`, `GET /api/exercises/:id/history`, `/api/routines` CRUD + `POST /api/routines/:id/duplicate`,
`/api/workouts` CRUD + `GET /api/workouts/last`, `/api/meals` · `/api/water` · `/api/sleep` · `/api/weight` CRUD,
`/api/goals` CRUD (enriched list), `GET /api/dashboard`, `GET /api/analytics/summary`, `POST /api/ai/chat` +
`GET /api/ai/insights`. **The full client contract is implemented.**

**Seed** (`npm run seed`; `npm run seed -- --library` for the library only): upserts the 298-exercise library (ids stable;
`client/src/mocks/exercises.js` is generated from `server/src/seed/exercises.js`), wipes both demo accounts and all their
records, then recreates each with 2 routines (user-made PPL + AI Upper/Lower), 8 weeks of logs — 27 progressive
strength sessions (PRs computed in date order) + ~21 cardio sessions, ~190 meals, 112 water entries, 56 nights of
sleep, 19 weigh-ins — and 6 goals spanning in-progress / completed / overdue.

## Demo accounts (mock mode)

| Role | Email | Password |
|---|---|---|
| Male (Aarav) | `demo.male@vitalsync.app` | `Demo@1234` |
| Female (Diya) | `demo.female@vitalsync.app` | `Demo@1234` |

These match the backend seed. The gender drives the dashboard **BodyFigure**, so log in as each to see
the male/female silhouette. The login page also has one-click ♂/♀ demo buttons.

## Offline account persistence

With `VITE_USE_MOCK=true`, registration and login use the same browser-local account registry.
New accounts start with empty workouts, meals, water, sleep, weight history, goals, routines and
coach conversations. Only the fixed Aarav/Diya demo IDs receive generated sample data. Profile
measurements entered during signup and daily target settings are not fitness logs.

- `vitalsync_users`: persistent profiles and salted PBKDF2 password verifiers for registered users.
- `vitalsync_data:<userId>`: that user's logs, routines, goals and coach conversation history.
- `vitalsync_active_workout:<userId>`: that user's unfinished workout.
- `vitalsync_token` and `vitalsync_user`: current session only; logout removes just these two keys.

Offline accounts belong to the current browser and origin (use the same hostname and port).
Refresh and logout preserve them; clearing site data removes them. This remains the course/demo
mode; the existing MongoDB/bcrypt API is used when `VITE_USE_MOCK=false`.
Accounts created by the old in-memory mock implementation cannot be recovered after its module
was reloaded: no credential record was saved. Those accounts need to be registered once again.
Old workout drafts without an owner key are not shown to another account.

Regression checks: `npm --prefix client test`, `npm --prefix client run lint`, and `npm run build`.
To verify in the UI, register a unique email, check the empty dashboard, add 250 ml water, reload,
log out, reload the login page and log back in. The 250 ml must remain. Register a second account
and confirm it is empty, then log into both demos and confirm their sample data remains.

## Frontend folder structure (`client/`)

```
design/            (repo root) Stitch reference per page (code.html + screen.png)
public/images/body/ BodyFigure models: male-model.png / female-model.png — each a single
                    front+back anatomical render on a black background (from the Stitch
                    "Integrated Body Models" dashboard). BodyFigure shows them in a dark panel
                    with a Male/Female preview toggle.
src/
  api/       client.js (+ JWT interceptor) and one module per domain (authApi, ...)
  mocks/     demo users + persistent, per-user offline implementations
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
| GET | `/api/health` | — | `{ status: ok\|degraded, db: connected\|… }` |
| POST | `/api/auth/register` | `{ name, email, password, confirmPassword?, age, gender, heightCm, weightKg, goal }` | `201 { token, user }` · 409 duplicate email |
| POST | `/api/auth/login` | `{ email, password }` | `{ token, user }` · 401 bad credentials |
| GET | `/api/auth/me` | Bearer token | `user` |
| GET | `/api/dashboard` | — | `{ nutrition: { consumed, goal, remaining, bars[14] }, healthStats: { water: { value, unit, goal }, caloriesBurned, weight }, steps: { value, goal }, activity[7] ({ label, value } minutes), progress: { percent, completed, total }, badges: { sleep, waterGoal, recovery, workoutLoad }, upcoming: [{ id, name, when, time }] }` — `upcoming` = next routine days with the user's usual start time (`null` if none logged) |
| GET | `/api/exercises` | query `search` (name contains), `muscle` (exact, case-insensitive), `equipment` (`Barbell\|Dumbbell\|Cable\|Machine\|Bodyweight\|Kettlebell\|Other`) | `[{ id, name, primaryMuscle, muscles[], equipment, category }]` — 298-exercise library; the Active Workout "Add Exercise" picker searches it (custom names still allowed) |
| GET | `/api/exercises/:id` | — | exercise · 404 |
| GET | `/api/exercises/:id/history` | — | `{ exercise, bestSet: { weightKg, reps, e1rm, date }\|null, e1rmSeries: [{ date, e1rm }] (oldest→newest), sessions: [{ sessionId, date, name, sets: [{ type, weightKg, reps }], volumeKg, bestSet }] (newest first) }` — the caller's sessions only; warm-ups and unticked sets excluded; e1RM = Epley `weight × (1 + reps/30)` |
| GET | `/api/workouts` | query `from`, `to` (YYYY-MM-DD), `type`; optional `page` (≥1) + `limit` (1–100, default 20) | `[session]` newest first — or `{ items, total, page, limit, pages }` when `page` is given |
| GET | `/api/workouts/last` | query `exercise` (name) | `{ sessionId, date, name, sets: [{ type, weightKg, reps }], bestSet }` from the most recent session containing it, or `null` |
| POST / GET / PUT / DELETE | `/api/workouts` · `/api/workouts/:id` | `session` (see **Sessions** below) | `201` session · session · session · `{ id }` |
| GET/POST | `/api/routines` · `/api/routines/:id` (GET/PUT/DELETE) | `routine` (see **Routines** below) | `201` routine · `[routine]` newest first · PUT = full replace (day `id`s preserved when sent) · DELETE `{ id }` |
| POST | `/api/routines/:id/duplicate` | — | `201` copy named `"<name> (copy)"`, `source: "user"`, fresh day ids |
| GET/POST | `/api/meals` · `/api/meals/:id` (PUT/DELETE) | `{ date, type: Breakfast\|Lunch\|Dinner\|Snack, name, calories (0–10000), proteinG, carbsG, fatG (0–1000) }` | meal · `[meal]` |
| GET/POST | `/api/water` · `/api/water/:id` (PUT/DELETE) | `{ date, amountMl (1–5000) }` | entry · `[entry]` |
| GET/POST | `/api/sleep` · `/api/sleep/:id` (PUT/DELETE) | `{ date, bedtime, wakeTime, quality (1–5), notes? }` — `durationH` is derived server-side (wraps past midnight) | entry (with `durationH`) · `[entry]` |
| GET/POST | `/api/weight` · `/api/weight/:id` (PUT/DELETE) | `{ date, weightKg (30–300) }` | entry · `[entry]` |

All four log lists accept `?from=YYYY-MM-DD&to=YYYY-MM-DD` and return newest first.
| GET/POST | `/api/goals` · `/api/goals/:id` (PUT/DELETE) | `{ type, title, targetValue (0.1–1000000), unit, deadline, current? (custom only; dropped for other types) }` — POST requires `deadline > today`, PUT does not; `createdAt` is set by the server | `201` goal · `[goal + { current, progress, progressReal, status }]` · goal · `{ id }` |
| PUT | `/api/users/me` | any editable subset of `{ name, email, age, gender, heightCm, weightKg, goal, dailyTargets, targetWeightKg, unitPreference, favoriteActivityTypes }` (`dailyTargets` merges partially; unknown keys → 400) | updated `user` · 409 email taken |
| PUT | `/api/users/me/password` | `{ currentPassword, newPassword }` | `{ ok: true }` · 400 if current is wrong |
| GET | `/api/analytics/summary` | query params (see below) | `{ kpis, trend, weekly, workoutSplit, table, meta }` |
| POST | `/api/ai/chat` | `{ message, history: [{ role: user\|assistant, content }], analytics? }` | `{ reply, insights, program?, plan?, chips? }` · 503 if Gemini is slow/unavailable · per-user limit 30 / 15 min |
| GET | `/api/ai/insights` | — | `{ history: [], insights }` (insight cards computed from the DB) |

`user` = `{ id, name, email, gender, age, heightCm, weightKg, goal, dailyTargets, targetWeightKg, unitPreference, favoriteActivityTypes }`
where `dailyTargets = { waterMl, calories, sleepHours }`, `unitPreference` ∈ `kg | lbs` (default `kg`) and
`favoriteActivityTypes` is an array of workout types (starred on the Start New Session grid). `dailyTargets.waterMl` drives the Hydration
ring goal, `dailyTargets.calories` the Nutrition target, `dailyTargets.sleepHours` the Sleep target
line; `targetWeightKg` + `heightCm` drive the Weight KPI row (target line + BMI). Token stored in
`localStorage`.
All list resources: `POST` returns the created item, `PUT` the updated item, `DELETE` `{ id }`, `GET` an
array. `date` = `YYYY-MM-DD` (never future); `bedtime`/`wakeTime` = `HH:MM` 24h.

**Sessions** (`/api/workouts`) — `type` ∈ `Strength | Cardio | Cycling | Running | Swimming | Yoga | HIIT | Sports | Other`.
Common fields: `{ date, type, name, durationMin (1–600), intensity: Low|Medium|High, calories (0–5000), notes?, startTime? (HH:MM), rpe? (1–10) }`.
Non-strength sessions may add `distanceM?` (0–100000; Running/Cycling entered in km, Swimming in m) and `laps?` (0–500, Swimming).
Strength sessions (logged live via `/workouts/active`) add
`exercises: [{ name, muscles: [string], note?, sets: [{ type: normal|warmup|drop, weightKg (0–500), reps (1–100), done: true }] }]`,
and optional `routineId` / `dayId`. The **server computes** `volumeKg` (Σ weightKg × reps), `totalSets`, `totalReps` and
`prs: [{ exercise, weightKg, reps, e1rm, prevE1rm }]` on every save — counting only completed (`done: true`) `normal`/`drop`
sets; warm-ups and unticked sets never count. A PR is a best working set whose Epley e1RM (`weight × (1 + reps/30)`) beats
every earlier session's for that exercise. Any `volumeKg`/`totalSets` sent by the client is ignored. **All weights are stored
in kg**; the client converts for display/input using the user's `unitPreference` (1 kg = 2.20462 lbs, 1 decimal).

**Routines** (`/api/routines`) — `{ id, name, source: user|ai (default user), goal, daysPerWeek (1–7), equipment, durationMin? (5–300), createdAt (YYYY-MM-DD),
days: [{ id, name, muscles: [string], exercises: [{ name, muscles, sets (1–20), reps (string, e.g. "6-8"; numbers are coerced), targetKg? (0–500), targetReps? (1–100), warmup?, rpe? (1–10), restSec? (0–600) }] }] }`.
`POST` returns the routine with ids assigned to each day; at least one day with one exercise is required. "Save to My Programs" in the AI Coach posts the
`program` from `/api/ai/chat` with `source: "ai"`; the Workouts › Routines tab and Start New Session › Strength both start a
routine day in the same Active Workout flow.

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
`meta = { label, unit, category, from, to }`. Filters are mirrored in the page's URL query string; blank values (`from=`)
are treated as unset. Server-side every number comes from MongoDB aggregation pipelines (per-day `$group` buckets,
`$unionWith` across the five log collections for the streak, `$project`ed table rows) — only the ≤ range-length daily
buckets and the table rows are materialised in JS. `weight` trend values are `null` on days without a weigh-in.

**AI Coach** — `POST /api/ai/chat` with the running `history` (last 10 messages are used) returns a `reply`,
`insights` (5 cards computed **in code** from the DB, never by the model — `[{ key: workouts|energy|muscle|sleep|water,
label, value, sub, delta?, empty }]`, `empty: true` → neutral "no data" state), and optionally a `program` (routine body
without ids — rendered as a card with "Save to My Programs") or `chips` (follow-up choices the client renders as buttons).
Not medical advice.

- **Provider**: Google Gemini via `@google/genai`; model from `GEMINI_MODEL` (default `gemini-3.5-flash-lite`). The key
  never leaves the server.
- **Context** (`services/aiContextService.js`): profile + daily targets; last 30 days as **aggregates only** (this
  week / last week / 30-day rollups, 4-week trend, last 7 days per day: sessions, minutes, volume, sets per muscle,
  kcal + macros, water vs target, sleep hours/quality, weight); active goals with progress. When the request carries
  `analytics` filters (from Analytics › "Ask AI about this"), that filtered summary is included too. The exercise
  library (ids + names) is added only for program generation. Everything is scoped to `req.user`.
- **System prompt**: answers only from the context and says when data isn't logged; numbers-based; no diagnoses
  (refers to a professional for pain/injury/symptoms); declines unsafe restriction or overtraining; concise; no
  device/wearable suggestions.
- **Programs**: a training-split request with missing days-per-week / equipment / experience returns a question +
  `chips` instead of guessing (goal defaults from the profile). Once known, Gemini is called in JSON mode with a
  `responseSchema`; the result is validated with zod and every `exerciseId` must exist in the library — invalid output
  is sent back for one retry, then a friendly 502. Saved programs post to `/api/routines` with `source: "ai"` and keep
  `exerciseId` per exercise.
- **Daily-target plans** (`services/planService.js`): asking about calories / macros / water / sleep / "set my targets"
  triggers a short intake — activity level (or "use my logged workouts") and, for lose/gain goals, pace; every
  question has a Skip/default. Targets are **computed in code**: Mifflin-St Jeor BMR × activity factor → TDEE,
  goal-adjusted by pace (deficit capped at 20 % of TDEE, never below 1500 / 1200 kcal), protein 1.6–2.0 g/kg, fat
  25–30 %, carbs the remainder, water ≈ 35 ml/kg + training bonus, sleep 7.5–8 h. Gemini only explains the numbers.
  The response carries `plan` and the client card can **Apply as daily targets** (`PUT /api/users/me`) or **Add as
  goals** (water / sleep / weight via `POST /api/goals`).
- **Safeguards**: 25 s timeout → 503 `{ message }`; per-user rate limit; failures logged by error class only (no key,
  no prompt).
- In mock mode (`VITE_USE_MOCK=true`) the client's keyword-routed mock coach still works unchanged.

## Routes

Top nav: **Overview · Log · Body · Goals · Analytics · AI Coach**. The avatar menu holds only account items.

| Route | Page |
|---|---|
| `/` · `/login` · `/register` | Landing, auth |
| `/dashboard` | Overview (body figure, nutrition, hydration quick-add, activity, goals progress) |
| `/log` → `/log/workouts` | Log hub with sub-tabs Workouts · Nutrition · Water · Sleep |
| `/log/workouts` (`?tab=routines`) · `/log/workouts/new` · `/log/workouts/new/:activityType` · `/log/workouts/active` | Workout history/routines, Start New Session, cardio form, Active Workout |
| `/log/nutrition` · `/log/water` · `/log/sleep` | Meals, hydration, sleep trackers |
| `/body` | Weight KPIs, trend, entries |
| `/goals` · `/analytics` · `/ai-coach` · `/profile` | unchanged |

Legacy redirects (query string preserved): `/workouts/*` → `/log/workouts/*`, `/meals` → `/log/nutrition`,
`/water` → `/log/water`, `/sleep` → `/log/sleep`, `/weight` → `/body`, `/home` → `/dashboard`.

## Workout flow

`/log/workouts/new` (Start New Session: All / Recent / Favorites grid) → Strength opens the routine picker
(Quick Start or a saved routine day) → `/log/workouts/active`; any other type → `/log/workouts/new/:activityType`
(cardio form, prefilled). The in-progress strength session lives in `localStorage['vitalsync_active_workout']`;
a "Resume workout" banner shows on every other page until it is finished or discarded. Finish → summary
(duration, volume, sets, PRs vs. previous sessions) → `POST /api/workouts`.

## Administration

Administration is served by the same application at `/admin/login` and uses the real API and MongoDB even when the member-facing client runs in mock mode. Provision a dedicated account from a trusted shell. Use an email reserved for administration and a unique password of at least 16 characters, with an uppercase letter, number, and special character. Provide `ADMIN_EMAIL` and `ADMIN_PASSWORD` through protected environment variables for this one command, then remove them from the shell environment.

```sh
npm --prefix server run admin:create
```

Run the regular API and client. Use the exact client origin in `CLIENT_URL`, including the local port. In production, use HTTPS and forward `/api/admin` to Express on the application's origin. A separate API subdomain also works when the client and API are same-site and `VITE_ADMIN_API_URL` points to that API's `/api/admin`. Account changes use MongoDB transactions and require a replica set or a sharded cluster. Analytics aggregation requires MongoDB 5.0 or later. Set the API's existing `GEMINI_API_KEY` and `GEMINI_MODEL` for Intelligence.

Administrator sessions use a separate, short-lived HttpOnly cookie and are revocable on logout. Only the provisioning command creates administrator accounts. The member sign-in and password reset flows serve members. The administration UI can activate, deactivate, or suspend member accounts. Status changes revoke existing member sessions, and the audit entry commits in the same transaction.

Analytics use UTC calendar dates. Activity collection starts when this version first connects to MongoDB. A successful member sign-in, registration, or tracked feature API response counts as activity. Events are deduplicated by member, feature, and UTC hour. Last recorded activity is sampled at most once per five minutes per API process. DAU, WAU, and MAU use rolling 1-, 7-, and 30-day windows. Day-seven retention uses fully observed signup cohorts and counts returns on the seventh UTC day after signup. Zero means the system observed no matching activity over a covered period. A dash means coverage is insufficient. The current day is partial. Historical registration figures reflect currently retained accounts. Member account deletion removes associated activity.

The dashboard and CSV use the same bounded MongoDB aggregations. Administrative Intelligence uses Gemini to choose a read-only query from an allowlist. Query parameters are validated on the server, and reply statistics and chart values are assembled from the results. The model receives the administrator's question and recent conversation text, so avoid submitting private account details or credentials. Account records, tokens, and fitness payloads are excluded from the analytics tools. Session duration, geographic distribution, and historical infrastructure telemetry are currently unavailable.

The admin integration test uses a uniquely named disposable database on a test MongoDB replica set. To run it, set `ADMIN_TEST_MONGO_URI` to that test server's connection string and run `npm --prefix server test`. The test uses a simulated Gemini response for tool selection and real MongoDB data for results.
