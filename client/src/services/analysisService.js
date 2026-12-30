// Analysis list API (stored on the backend, per Google account).
import api from './api.js';

export const getAnalysisList = async () => (await api.get('/api/analysis')).data;
export const addToAnalysis = async (ids) => (await api.post('/api/analysis', { ids })).data;
export const removeFromAnalysis = async (ids) => (await api.post('/api/analysis/remove', { ids })).data;
export const clearAnalysis = async () => (await api.delete('/api/analysis')).data;
export const refreshAnalysis = async () => (await api.post('/api/analysis/refresh')).data;
