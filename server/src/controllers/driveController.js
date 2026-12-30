import crypto from 'crypto';
import env from '../config/env.js';
import { SCOPES, createGoogleOAuthClient, isGoogleConfigured } from '../config/google.js';
import {
  getDriveClient, getDriveUser, listFiles, getHome, getThumbnail,
  isValidType, isValidSort, isValidView,
} from '../services/driveService.js';
import ApiError from '../utils/ApiError.js';

const saveSession = (req) =>
  new Promise((resolve, reject) => req.session.save((err) => (err ? reject(err) : resolve())));

// Send the browser back to the React Drive page with a status in the URL.
const backToClient = (res, params) =>
  res.redirect(`${env.CLIENT_URL}/drive?${new URLSearchParams(params)}`);

// GET /api/drive/auth  -> sends the user to Google's sign-in page
export const startAuth = async (req, res) => {
  if (!isGoogleConfigured()) {
    return backToClient(res, { error: 'not_configured' });
  }

  const oauth2Client = createGoogleOAuthClient();

  // Random "state" protects against fake callback requests (CSRF).
  const state = crypto.randomBytes(32).toString('hex');
  req.session.googleOAuthState = state;
  await saveSession(req);

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline', // also gives a refresh token
    prompt: 'consent',
    scope: SCOPES,
    state,
  });

  res.redirect(authUrl);
};

// GET /api/drive/callback  -> Google sends the user back here
export const handleCallback = async (req, res) => {
  const { code, state, error } = req.query;

  if (error) {
    // e.g. the user clicked "Cancel" on Google's page
    return backToClient(res, { error });
  }

  if (!code || !state || state !== req.session.googleOAuthState) {
    return backToClient(res, { error: 'invalid_state' });
  }

  delete req.session.googleOAuthState;

  try {
    const oauth2Client = createGoogleOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);

    // DEVELOPMENT ONLY: tokens kept in server memory (session).
    req.session.googleTokens = tokens;
    delete req.session.googleUser; // re-read for the (possibly different) new account
    await saveSession(req);

    backToClient(res, { connected: '1' });
  } catch (err) {
    console.error('Google OAuth error:', err.message);
    backToClient(res, { error: 'token_exchange_failed' });
  }
};

// GET /api/drive/status
export const getStatus = async (req, res) => {
  const configured = isGoogleConfigured();

  if (!req.session.googleTokens) {
    return res.json({ success: true, configured, connected: false, user: null });
  }

  try {
    const { drive } = getDriveClient(req);
    const user = await getDriveUser(drive);
    res.json({ success: true, configured, connected: true, user });
  } catch (err) {
    // Token expired or revoked: forget it.
    console.error('Drive status error:', err.message);
    delete req.session.googleTokens;
    delete req.session.googleUser;
    res.json({ success: true, configured, connected: false, user: null });
  }
};

// GET /api/drive/files?folderId=&pageToken=&search=&type=&view=&sort=
export const getFiles = async (req, res) => {
  if (!req.session.googleTokens) {
    throw new ApiError(401, 'Connect Google Drive first');
  }

  const {
    folderId, pageToken, search, type, view, sort,
  } = req.query;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : 50;

  // Only allow real Drive IDs (letters, numbers, - and _).
  if (folderId && !/^[\w-]+$/.test(folderId)) {
    throw new ApiError(400, 'Invalid folder id');
  }
  if (search !== undefined && (typeof search !== 'string' || search.length > 100)) {
    throw new ApiError(400, 'Search text must be 100 characters or fewer');
  }
  if (!isValidType(type)) throw new ApiError(400, 'Invalid file type filter');
  if (!isValidSort(sort)) throw new ApiError(400, 'Invalid sort order');
  if (!isValidView(view)) throw new ApiError(400, 'Invalid view');
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new ApiError(400, 'pageSize must be between 1 and 100');
  }

  try {
    const { drive } = getDriveClient(req);
    const result = await listFiles(drive, {
      folderId, pageToken, search, type, view, sort, pageSize,
    });
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Drive listing error:', err.message);
    throw new ApiError(502, 'Unable to retrieve Google Drive files');
  }
};

// GET /api/drive/home  -> suggested folders and files (recently opened)
export const getHomeFiles = async (req, res) => {
  if (!req.session.googleTokens) {
    throw new ApiError(401, 'Connect Google Drive first');
  }
  try {
    const { drive } = getDriveClient(req);
    res.json({ success: true, ...(await getHome(drive)) });
  } catch (err) {
    console.error('Drive home error:', err.message);
    throw new ApiError(502, 'Unable to retrieve Google Drive files');
  }
};

// GET /api/drive/thumbnail/:fileId  -> the file's preview image
export const getFileThumbnail = async (req, res) => {
  if (!req.session.googleTokens) {
    return res.status(401).end();
  }
  const { fileId } = req.params;
  if (!/^[\w-]+$/.test(fileId)) return res.status(400).end();

  try {
    const { drive, oauth2Client } = getDriveClient(req);
    const thumb = await getThumbnail(drive, oauth2Client, fileId);
    if (!thumb) return res.status(404).end();

    res.set({
      'Content-Type': thumb.contentType,
      'Cache-Control': 'private, max-age=3600',
      'Cross-Origin-Resource-Policy': 'cross-origin', // let the React app (other port) show it
    });
    res.send(thumb.body);
  } catch (err) {
    console.error('Thumbnail error:', err.message);
    res.status(404).end();
  }
};

// POST /api/drive/disconnect
export const disconnect = async (req, res) => {
  const tokens = req.session.googleTokens;

  if (tokens) {
    try {
      const oauth2Client = createGoogleOAuthClient();
      await oauth2Client.revokeToken(tokens.refresh_token || tokens.access_token);
    } catch (err) {
      console.error('Token revoke failed (ignored):', err.message);
    }
    delete req.session.googleTokens;
    delete req.session.googleUser;
    await saveSession(req);
  }

  res.json({ success: true, message: 'Google Drive disconnected' });
};
