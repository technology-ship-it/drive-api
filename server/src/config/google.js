// Google OAuth settings.
import { google } from 'googleapis';
import env from './env.js';

// Read-only access: the app can view Drive files but never change or delete them.
export const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];

// True only when real credentials have been pasted into server/.env
export const isGoogleConfigured = () =>
  Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) &&
  !env.GOOGLE_CLIENT_ID.startsWith('YOUR_') &&
  !env.GOOGLE_CLIENT_SECRET.startsWith('YOUR_');

export const createGoogleOAuthClient = () =>
  new google.auth.OAuth2(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, env.GOOGLE_REDIRECT_URI);

export { google };
