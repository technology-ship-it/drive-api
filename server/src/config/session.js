// Session = a small memory the server keeps for each browser,
// linked by a cookie called "company.sid".
// DEVELOPMENT: sessions are saved encrypted in server/data/sessions.enc,
// so restarting the backend keeps you connected to Google Drive.
// Production will store tokens encrypted in MongoDB.
import session from 'express-session';
import env from './env.js';
import FileSessionStore from './fileSessionStore.js';

const sessionMiddleware = session({
  name: 'company.sid',
  store: new FileSessionStore(env.SESSION_SECRET),
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,                       // JavaScript in the browser cannot read it
    secure: env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,          // 1 day
  },
});

export default sessionMiddleware;
