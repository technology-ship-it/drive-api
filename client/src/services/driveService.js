// Google Drive API calls (all go through our backend, never directly to Google).
import api, { API_URL } from './api.js';

// The browser goes to this address to start Google sign-in.
export const DRIVE_AUTH_URL = `${API_URL}/api/drive/auth`;

export const getDriveStatus = async () => {
  const { data } = await api.get('/api/drive/status');
  return data; // { configured, connected, user }
};

// Options: folderId, pageToken, search, type, view, sort
export const getDriveFiles = async (options = {}) => {
  const params = Object.fromEntries(
    Object.entries(options).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  const { data } = await api.get('/api/drive/files', { params });
  return data; // { files, nextPageToken }
};

export const disconnectDrive = async () => {
  const { data } = await api.post('/api/drive/disconnect');
  return data;
};

export const getDriveHome = async () => {
  const { data } = await api.get('/api/drive/home');
  return data; // { folders, files }
};

// Image URL for a file preview (served through our backend with the user's login).
export const thumbnailUrl = (fileId) => `${API_URL}/api/drive/thumbnail/${fileId}`;
