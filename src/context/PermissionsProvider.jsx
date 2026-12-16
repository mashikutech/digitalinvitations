import { useEffect, useState, useRef, useCallback } from 'react';
import { PermissionsContext } from './PermissionContext';
import api from '../utils/api';

export function PermissionsProvider({ children }) {
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(() => !!localStorage.getItem('token'));
  const [ownerSession, setOwnerSession] = useState(null);
  const [error, setError] = useState(null);
  const request = useRef(0);

  const refreshPermissions = useCallback(async () => {
    const token = localStorage.getItem('token');
    const current = ++request.current;
    setOwnerSession(null);
    setError(null);
    setLoading(!!token);
    if (!token) {
      setPermissions([]);
      return [];
    }

    try {
      const { data } = await api.get('/api/allen');
      if (current !== request.current || token !== localStorage.getItem('token')) return [];
      if (data.isSystemOwner === true) setOwnerSession(token);
      const fetched = data.permissions || [];
      setPermissions(fetched);
      return fetched;
    } catch (err) {
      if (current === request.current) {
        setError(err.response?.data?.message || 'Failed to fetch permissions');
        setPermissions([]);
      }
      return [];
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPermissions();
    const onStorage = e => {
      if (e.key === 'token' || e.key === null) refreshPermissions();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refreshPermissions]);

  const isSystemOwner = !!ownerSession && ownerSession === localStorage.getItem('token');
  return (
    <PermissionsContext.Provider value={{ permissions, isSystemOwner, loading, error, refreshPermissions }}>
      {children}
    </PermissionsContext.Provider>
  );
}
