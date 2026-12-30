// Session = a small memory the server keeps for each browser,
// linked by a cookie called "company.sid".
// - With MONGO_URI set: sessions are saved (encrypted) in MongoDB, so a
//   redeploy or restart keeps users connected to Google Drive.
// - Without it (local development): saved encrypted in server/data/sessions.enc.
import session from 'express-session';
import env, { isMongoConfigured } from './env.js';
import FileSessionStore from './fileSessionStore.js';
import MongoSessionStore from './mongoSessionStore.js';

const isProduction = env.NODE_ENV === 'production';

const store = isMongoConfigured()
  ? new MongoSessionStore(env.SESSION_SECRET)
  : new FileSessionStore(env.SESSION_SECRET);

if (isProduction && !isMongoConfigured()) {
  console.warn('⚠️  MONGO_URI is not set: sessions are kept on local disk and are lost on every redeploy.');
}

const sessionMiddleware = session({
  name: 'company.sid',
  store,
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  proxy: isProduction,                    // trust Render's HTTPS proxy for the secure cookie
  cookie: {
    httpOnly: true,                       // JavaScript in the browser cannot read it
    secure: isProduction,                 // HTTPS only in production
    // The frontend and backend live on different sites in production,
    // so the cookie must be allowed cross-site ("none" requires secure).
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000,          // 1 day
  },
});

export default sessionMiddleware;
