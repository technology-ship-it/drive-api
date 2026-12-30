// ============================================
// Axios configuration - the ONE place that knows
// where the backend lives.
// ============================================
import axios from 'axios';

// Read from client/.env  ->  VITE_API_URL=http://localhost:5000
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000, // give up after 20 seconds
  withCredentials: true, // send the session cookie (needed for Google Drive login)
  headers: {
    'Content-Type': 'application/json',
  },
});

// Runs after every response. Turns any error into a friendly message.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    let message;

    if (error.response) {
      // Backend replied with an error status (404, 500, ...)
      message = error.response.data?.message || `Server error (${error.response.status})`;
    } else if (error.code === 'ECONNABORTED') {
      message = 'The backend took too long to respond.';
    } else {
      // No reply at all: server is off, wrong URL, or CORS blocked
      message = `Cannot reach the backend at ${API_URL}. Is the server running?`;
    }

    const friendly = new Error(message);
    friendly.status = error.response?.status ?? null; // e.g. 401, 404; null if no reply
    return Promise.reject(friendly);
  }
);

export default api;
