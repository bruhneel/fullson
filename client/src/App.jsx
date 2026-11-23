import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import { ProtectedRoute, GuestRoute } from './components/RouteGuards.jsx';

import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
// Signed-in pages load on demand so the landing/auth bundle stays small (charts etc. live here).
const AdminRoutes = lazy(() => import('./admin/AdminRoutes.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const LogLayout = lazy(() => import('./pages/LogLayout.jsx'));
const Workouts = lazy(() => import('./pages/Workouts.jsx'));
const StartSession = lazy(() => import('./pages/StartSession.jsx'));
const CardioSessionForm = lazy(() => import('./pages/CardioSessionForm.jsx'));
const ActiveWorkout = lazy(() => import('./pages/ActiveWorkout.jsx'));
const RoutineBuilder = lazy(() => import('./pages/RoutineBuilder.jsx'));
const Meals = lazy(() => import('./pages/Meals.jsx'));
const Water = lazy(() => import('./pages/Water.jsx'));
const Sleep = lazy(() => import('./pages/Sleep.jsx'));
const Weight = lazy(() => import('./pages/Weight.jsx'));
const Goals = lazy(() => import('./pages/Goals.jsx'));
const Analytics = lazy(() => import('./pages/Analytics.jsx'));
const AiCoach = lazy(() => import('./pages/AiCoach.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
import NotFound from './pages/NotFound.jsx';

// Dev-only component gallery. In production `import.meta.env.DEV` is false, so the branch
// and its lazy import are dead-code-eliminated — the chunk is never emitted or routed.
const DevComponents = import.meta.env.DEV ? lazy(() => import('./pages/DevComponents.jsx')) : null;

// Legacy path → new home, keeping the query string (e.g. ?tab=routines, ?edit=id).
function Redirect({ to }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}
function RedirectSplat({ to }) {
  const { '*': rest } = useParams();
  const { search } = useLocation();
  return <Navigate to={`${to}${rest ? `/${rest}` : ''}${search}`} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<Suspense fallback={<p role="status">Loading administration…</p>}><AdminRoutes /></Suspense>} />
      {/* Public shell: landing + guest-only auth pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>
      </Route>

      {/* Authenticated app shell */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />

          <Route path="/log" element={<LogLayout />}>
            <Route index element={<Navigate to="/log/workouts" replace />} />
            <Route path="workouts" element={<Workouts />} />
            <Route path="workouts/new" element={<StartSession />} />
            <Route path="workouts/new/:activityType" element={<CardioSessionForm />} />
            <Route path="workouts/active" element={<ActiveWorkout />} />
            <Route path="workouts/routines/new" element={<RoutineBuilder />} />
            <Route path="workouts/routines/:id" element={<RoutineBuilder />} />
            <Route path="nutrition" element={<Meals />} />
            <Route path="water" element={<Water />} />
            <Route path="sleep" element={<Sleep />} />
          </Route>

          <Route path="/body" element={<Weight />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/ai-coach" element={<AiCoach />} />
          <Route path="/profile" element={<Profile />} />

          {/* Legacy routes (bookmarks, old links) */}
          <Route path="/workouts/*" element={<RedirectSplat to="/log/workouts" />} />
          <Route path="/meals" element={<Redirect to="/log/nutrition" />} />
          <Route path="/water" element={<Redirect to="/log/water" />} />
          <Route path="/sleep" element={<Redirect to="/log/sleep" />} />
          <Route path="/weight" element={<Redirect to="/body" />} />
        </Route>
      </Route>

      {/* Dev-only component gallery */}
      {import.meta.env.DEV && DevComponents && (
        <Route
          path="/dev/components"
          element={
            <Suspense fallback={null}>
              <DevComponents />
            </Suspense>
          }
        />
      )}

      {/* Legacy/typo redirect + catch-all */}
      <Route path="/home" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
