// Reusable API service: one small function per backend endpoint.
// Pages and components call these instead of using axios directly.
import api from './api.js';

export const getHealth = async () => {
  const { data } = await api.get('/health');
  return data;
};

export const getTestConnection = async () => {
  const { data } = await api.get('/api/test');
  return data;
};

// fresh = true recounts Drive folders instead of using the 5-minute cache.
export const getDashboardSummary = async ({ fresh = false } = {}) => {
  const { data } = await api.get('/api/dashboard/summary', { params: fresh ? { fresh: 1 } : {} });
  return data.data;
};
