import { Link, Navigate, useLocation } from 'react-router-dom';
import { isAuthenticated } from '../../utils/auth';
import { usePermissions } from '../../context/PermissionContext';

export default function ProtectedRoute({ children }) {
  const { pathname } = useLocation();
  const { billing, loading, error, refreshPermissions } = usePermissions();
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  if (pathname === '/logout') return children;
  if (loading) return <p role="status" className="p-10 text-center">Checking access…</p>;
  if (error || !billing) {
    return (
      <div role="alert" className="p-10 text-center">
        Could not verify access. <button className="text-blue-700 underline" onClick={refreshPermissions}>Retry</button>
        <Link className="ml-4 underline" to="/logout">Logout</Link>
      </div>
    );
  }
  if (pathname !== '/subscription' && !['Active', 'Exempt'].includes(billing.status)) {
    return <Navigate to="/subscription" replace />;
  }
  return children;
}
