// ============================================
// Company AI - Backend entry point
// Start with:  npm run dev
// ============================================
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import env from './src/config/env.js';
import corsOptions from './src/config/cors.js';
import connectDB from './src/config/db.js';
import sessionMiddleware from './src/config/session.js';
import healthRoutes from './src/routes/healthRoutes.js';
import apiRoutes from './src/routes/index.js';
import notFound from './src/middleware/notFound.js';
import errorHandler from './src/middleware/errorHandler.js';

const app = express();

// On Render (and similar hosts) requests arrive through an HTTPS proxy.
// Trusting it lets Express see the real protocol, so secure cookies work.
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

// ---------- Middleware ----------
// Security headers. "cross-origin" lets the frontend (another site) show
// Drive thumbnails served by this API in <img> tags.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(corsOptions));              // allow the React app to call us (with cookies)
app.use(express.json());                 // read JSON request bodies
app.use(express.urlencoded({ extended: true }));
app.use(sessionMiddleware);              // remembers each browser (Google Drive login)

// Simple request logger (shows each request in the terminal)
app.use((req, res, next) => {
  console.log(`➡️  ${req.method} ${req.originalUrl}`);
  next();
});

// ---------- Routes ----------
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Welcome to the Company AI API' });
});
app.use('/health', healthRoutes); // GET /health
app.use('/api', apiRoutes);       // /api/test, /api/dashboard/summary, /api/drive/*

// ---------- Error handling (must be last) ----------
app.use(notFound);
app.use(errorHandler);

// ---------- Start ----------
const startServer = async () => {
  await connectDB();

  const server = app.listen(env.PORT, () => {
    console.log('==========================================');
    console.log(`🚀 Company AI Backend running on http://localhost:${env.PORT}`);
    console.log(`🌱 Environment: ${env.NODE_ENV}`);
    console.log(`🔓 CORS allowed for: ${env.CLIENT_URL}`);
    console.log('==========================================');
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`❌ Port ${env.PORT} is already in use. Close the other program or change PORT in server/.env`);
    } else {
      console.error('❌ Server error:', error.message);
    }
    process.exit(1);
  });
};

startServer();
