import { Outlet, useLocation } from 'react-router-dom';
import ErrorBoundary from '../components/ErrorBoundary.jsx';

// Landing, login and register own their full-bleed designs, so the public
// layout is just a passthrough shell. Kept as a seam for a shared footer later.
export default function PublicLayout() {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen bg-canvas">
      <ErrorBoundary key={pathname}>
        <Outlet />
      </ErrorBoundary>
    </div>
  );
}
