// CORS = which websites are allowed to call this API from a browser.
// We only allow our local React app (http://localhost:5173).
import env from './env.js';

const allowedOrigins = [env.CLIENT_URL, 'http://127.0.0.1:5173'];

const corsOptions = {
  origin(origin, callback) {
    // Requests with no origin (Postman, curl, browser address bar) are allowed.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked: ${origin} is not allowed`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
};

export default corsOptions;
