import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import { Skeleton } from '../common/index.js';

/**
 * Route guard that redirects unauthenticated users to /login.
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-light-surface flex items-center justify-center p-gutter-lg">
        <div className="w-full max-w-md flex flex-col gap-gutter-md">
          <Skeleton variant="text" lines={3} />
          <Skeleton variant="card" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children || <Outlet />;
}
