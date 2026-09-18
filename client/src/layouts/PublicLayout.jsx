import { Outlet } from 'react-router-dom';

// Landing, login and register own their full-bleed designs, so the public
// layout is just a passthrough shell. Kept as a seam for a shared footer later.
export default function PublicLayout() {
  return (
    <div className="min-h-screen bg-canvas">
      <Outlet />
    </div>
  );
}
