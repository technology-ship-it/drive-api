// Reports API.
import api from './api.js';

// Scanning a big Drive can take a while, so allow up to 2 minutes.
export const getDriveReport = async ({ fresh = false } = {}) => {
  const { data } = await api.get('/api/reports/drive', {
    params: fresh ? { fresh: 1 } : {},
    timeout: 120000,
  });
  return data; // { connected, account, report }
};
