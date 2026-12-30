// Loads variables from server/.env into process.env
// and exports them in one place so the rest of the code
// never reads process.env directly.
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  // A trailing "/" would break CORS matching and redirects, so strip it.
  CLIENT_URL: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  MONGO_URI: process.env.MONGO_URI || '',

  // Google Drive (Phase 4)
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
  GOOGLE_REDIRECT_URI:
    process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/api/drive/callback',

  // Signs the session cookie
  SESSION_SECRET: process.env.SESSION_SECRET || '',
};

// Optional: instead of pasting the Client ID/Secret, put the JSON file you
// downloaded from Google Cloud at server/google-credentials.json.
// Values in .env (if filled) win over the file.
const credentialsFile = path.resolve(process.env.GOOGLE_CREDENTIALS_FILE || 'google-credentials.json');
const isPlaceholder = (v) => !v || v.startsWith('YOUR_');
if (fs.existsSync(credentialsFile) && (isPlaceholder(env.GOOGLE_CLIENT_ID) || isPlaceholder(env.GOOGLE_CLIENT_SECRET))) {
  try {
    const json = JSON.parse(fs.readFileSync(credentialsFile, 'utf8'));
    const creds = json.web || json.installed || {};
    if (creds.client_id && creds.client_secret) {
      env.GOOGLE_CLIENT_ID = creds.client_id;
      env.GOOGLE_CLIENT_SECRET = creds.client_secret;
      console.log('🔑 Google credentials loaded from google-credentials.json');
    }
  } catch (error) {
    console.error('❌ Could not read google-credentials.json:', error.message);
  }
}

if (!env.SESSION_SECRET) {
  console.warn('⚠️  SESSION_SECRET is missing in server/.env - using an insecure development value.');
  env.SESSION_SECRET = 'dev-only-insecure-secret';
}

// True only when a real MongoDB connection string has been provided.
export const isMongoConfigured = () =>
  Boolean(env.MONGO_URI) && env.MONGO_URI !== 'your_mongodb_connection_string';

export default env;
