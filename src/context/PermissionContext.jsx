import { createContext, useContext } from 'react';

export const PermissionsContext = createContext({
  permissions: [],
  isSystemOwner: false,
  canManagePackages: false,
  loading: false,
  error: null,
  refreshPermissions: async () => [],
});

export const usePermissions = () => useContext(PermissionsContext);
