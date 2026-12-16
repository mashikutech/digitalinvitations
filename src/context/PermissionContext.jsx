import { createContext, useContext } from 'react';

export const PermissionsContext = createContext({
  permissions: [],
  isSystemOwner: false,
  loading: false,
  error: null,
  refreshPermissions: async () => [],
});

export const usePermissions = () => useContext(PermissionsContext);
