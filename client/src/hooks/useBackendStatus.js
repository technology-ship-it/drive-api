// Custom hook that checks GET /health and GET /api/test.
// status is one of: 'checking' | 'connected' | 'disconnected'
import { useCallback, useEffect, useState } from 'react';
import { getHealth, getTestConnection } from '../services/systemService.js';

const REFRESH_EVERY_MS = 15000; // re-check every 15 seconds

export default function useBackendStatus() {
  const [status, setStatus] = useState('checking');
  const [health, setHealth] = useState(null);
  const [testMessage, setTestMessage] = useState('');
  const [error, setError] = useState('');
  const [lastChecked, setLastChecked] = useState(null);

  const checkConnection = useCallback(async () => {
    try {
      const [healthRes, testRes] = await Promise.all([getHealth(), getTestConnection()]);
      setHealth(healthRes);
      setTestMessage(testRes.message);
      setError('');
      setStatus('connected');
    } catch (err) {
      setHealth(null);
      setTestMessage('');
      setError(err.message);
      setStatus('disconnected');
    } finally {
      setLastChecked(new Date());
    }
  }, []);

  useEffect(() => {
    checkConnection();
    const timer = setInterval(checkConnection, REFRESH_EVERY_MS);
    return () => clearInterval(timer);
  }, [checkConnection]);

  return { status, health, testMessage, error, lastChecked, checkConnection };
}
