import { Navigate } from 'react-router-dom';
import { usePermissions } from '../../context/PermissionContext';
import Layout from '../layout/Layout';

export default function OwnerRoute({ children }) {
  const { isSystemOwner, loading, error, refreshPermissions } = usePermissions();
  if (loading || error) {
    return (
      <Layout>
        {loading ? <p role="status">Checking access…</p> : (
          <p role="alert">Could not verify access. <button className="text-blue-700 underline" onClick={refreshPermissions}>Retry</button></p>
        )}
      </Layout>
    );
  }
  return isSystemOwner ? children : <Navigate to="/403" replace />;
}
