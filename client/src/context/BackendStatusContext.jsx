// Shares the backend connection status with every component
// (header badge, dashboard card...) without checking twice.
import { createContext, useContext } from 'react';
import useBackendStatus from '../hooks/useBackendStatus.js';

const BackendStatusContext = createContext(null);

export function BackendStatusProvider({ children }) {
  const value = useBackendStatus();
  return <BackendStatusContext.Provider value={value}>{children}</BackendStatusContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBackend() {
  const context = useContext(BackendStatusContext);
  if (!context) throw new Error('useBackend must be used inside <BackendStatusProvider>');
  return context;
}
