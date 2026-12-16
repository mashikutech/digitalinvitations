import { useEffect, useState, useRef, useCallback } from 'react';
import { PermissionsContext } from './PermissionContext';
import api from '../utils/api';

export function PermissionsProvider({ children }) {
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(() => !!localStorage.getItem('token'));
  const [packageSession, setPackageSession] = useState(null);
  const [ownerSession, setOwnerSession] = useState(null);
  const [error, setError] = useState(null);
  const [billing, setBilling] = useState(null);
  const request = useRef(0);

  const refreshPermissions = useCallback(async () => {
    const token = localStorage.getItem('token');
    const current = ++request.current;
    setOwnerSession(null);
    setPackageSession(null);
    setBilling(null);
    setError(null);
    setLoading(!!token);
    if (!token) {
      setPermissions([]);
      return [];
    }

    try {
      const { data } = await api.get('/api/allen');
      if (current !== request.current || token !== localStorage.getItem('token')) return [];
      // Older permission responses identify owners through system ownership or billing.
      const owner = data.isSystemOwner === true || data.billing?.canPay === true;
      if (data.canManagePackages === true || (data.canManagePackages === undefined && owner)) {
        setPackageSession(token);
      }
      if (data.isSystemOwner === true) setOwnerSession(token);
      setBilling(data.billing);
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

  useEffect(() => {
    const interceptor = api.interceptors.response.use(undefined, err => {
      if (err.response?.status === 402 && err.response.data?.code === 'SUBSCRIPTION_REQUIRED') {
        setBilling(err.response.data.billing);
      }
      return Promise.reject(err);
    });
    return () => api.interceptors.response.eject(interceptor);
  }, []);

  useEffect(() => {
    if (billing?.status !== 'Active' || !billing.endDate) return;
    const check = () => {
      if (Date.now() >= Date.parse(billing.endDate)) refreshPermissions();
    };
    const timer = setInterval(check, 30000);
    window.addEventListener('focus', check);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', check);
    };
  }, [billing, refreshPermissions]);

  const canManagePackages = !!packageSession && packageSession === localStorage.getItem('token');
  const isSystemOwner = !!ownerSession && ownerSession === localStorage.getItem('token');
  return (
    <PermissionsContext.Provider value={{ permissions, isSystemOwner, canManagePackages, billing, loading, error, refreshPermissions }}>
      {children}
    </PermissionsContext.Provider>
  );
}
