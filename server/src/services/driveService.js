// Everything that talks to the Google Drive API lives here.
import { google, createGoogleOAuthClient } from '../config/google.js';
import { isJunk } from '../utils/fileKinds.js';

const FOLDER_MIME = 'application/vnd.google-apps.folder';

// Fields we ask Google for on every file.
const FILE_FIELDS = [
  'id', 'name', 'mimeType', 'modifiedTime', 'viewedByMeTime', 'modifiedByMeTime',
  'size', 'webViewLink', 'iconLink', 'hasThumbnail', 'starred', 'shared', 'trashed',
  'owners(displayName,me)', 'lastModifyingUser(displayName,me)',
].join(',');

// File-type filters the UI can ask for -> Drive query fragments.
const TYPE_QUERIES = {
  folder: `mimeType = '${FOLDER_MIME}'`,
  spreadsheet: "(mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' or mimeType = 'application/vnd.ms-excel' or mimeType = 'text/csv')",
  document: "(mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' or mimeType = 'application/msword')",
  pdf: "mimeType = 'application/pdf'",
  presentation: "(mimeType = 'application/vnd.google-apps.presentation' or mimeType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation')",
  image: "mimeType contains 'image/'",
  video: "mimeType contains 'video/'",
};

// Allowed sort orders -> Drive orderBy values.
const SORT_ORDERS = {
  name: 'folder,name',
  name_desc: 'folder,name desc',
  modified: 'folder,modifiedTime desc',
  modified_asc: 'folder,modifiedTime',
  opened: 'viewedByMeTime desc',
  size: 'quotaBytesUsed desc',
};

// Views (left menu items) the UI offers.
const VIEWS = ['mydrive', 'recent', 'starred', 'shared', 'bin', 'storage'];

export const isValidType = (type) => !type || type === 'all' || Boolean(TYPE_QUERIES[type]);
export const isValidSort = (sort) => !sort || Boolean(SORT_ORDERS[sort]);
export const isValidView = (view) => !view || VIEWS.includes(view);

// Escape a value for use inside a Drive query string literal.
const escapeQuery = (value) => value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

const shapeFile = (f) => ({
  id: f.id,
  name: f.name,
  mimeType: f.mimeType,
  modifiedTime: f.modifiedTime,
  viewedByMeTime: f.viewedByMeTime || null,
  modifiedByMeTime: f.modifiedByMeTime || null,
  size: f.size ? Number(f.size) : null,
  webViewLink: f.webViewLink,
  iconLink: f.iconLink,
  hasThumbnail: Boolean(f.hasThumbnail),
  starred: Boolean(f.starred),
  shared: Boolean(f.shared),
  owner: f.owners?.[0]?.displayName || null,
  ownedByMe: Boolean(f.owners?.[0]?.me),
  lastModifiedBy: f.lastModifyingUser?.me ? 'You' : f.lastModifyingUser?.displayName || null,
  isFolder: f.mimeType === FOLDER_MIME,
});

// Build an authorised Drive client from the tokens saved in the session.
// When Google refreshes the access token, the new token is saved back.
export const getDriveClient = (req) => {
  const oauth2Client = createGoogleOAuthClient();
  oauth2Client.setCredentials(req.session.googleTokens);

  oauth2Client.on('tokens', (newTokens) => {
    req.session.googleTokens = { ...req.session.googleTokens, ...newTokens };
    req.session.save((error) => {
      if (error) console.error('Session save failed:', error.message);
    });
  });

  return { drive: google.drive({ version: 'v3', auth: oauth2Client }), oauth2Client };
};

export const getDriveUser = async (drive) => {
  const { data } = await drive.about.get({
    fields: 'user(displayName,emailAddress,photoLink), storageQuota(limit,usage,usageInDrive,usageInDriveTrash)',
  });
  return { ...data.user, storageQuota: data.storageQuota };
};

/**
 * List files.
 *  - folderId: list only that folder (otherwise the root of the view)
 *  - search:   search names AND file contents across the whole Drive (ignores folderId)
 *  - type:     one of TYPE_QUERIES keys, or 'all'
 *  - view:     mydrive | recent | starred | shared | bin | storage
 *  - sort:     one of SORT_ORDERS keys
 */
export const listFiles = async (drive, {
  folderId, pageToken, search, type, view = 'mydrive', sort, pageSize = 50,
} = {}) => {
  const conditions = [view === 'bin' ? 'trashed = true' : 'trashed = false'];
  const term = search?.trim();
  let orderBy = SORT_ORDERS[sort] || SORT_ORDERS.name;

  if (term) {
    const t = escapeQuery(term);
    conditions.push(`(name contains '${t}' or fullText contains '${t}')`);
    orderBy = undefined; // Google does not allow sorting fullText searches (relevance order)
  } else if (folderId) {
    conditions.push(`'${folderId}' in parents`);
  } else if (view === 'starred') {
    conditions.push('starred = true');
  } else if (view === 'shared') {
    conditions.push('sharedWithMe = true');
    orderBy = orderBy.replace('folder,', '');
  } else if (view === 'recent') {
    conditions.push(`mimeType != '${FOLDER_MIME}'`);
    orderBy = 'viewedByMeTime desc';
  } else if (view === 'storage') {
    conditions.push(`'me' in owners and mimeType != '${FOLDER_MIME}'`);
    orderBy = 'quotaBytesUsed desc';
  } else if (view === 'bin') {
    orderBy = orderBy.replace('folder,', '');
  } else {
    conditions.push("'root' in parents"); // only the top level of My Drive
  }

  if (type && type !== 'all') conditions.push(TYPE_QUERIES[type]);

  const { data } = await drive.files.list({
    pageSize,
    q: conditions.join(' and '),
    pageToken: pageToken || undefined,
    fields: `nextPageToken, files(${FILE_FIELDS})`,
    orderBy,
  });

  return {
    files: (data.files || []).map(shapeFile),
    nextPageToken: data.nextPageToken || null,
  };
};

// "Home" screen: folders and files you opened most recently.
export const getHome = async (drive) => {
  const list = (q, pageSize) => drive.files.list({
    pageSize,
    q: `trashed = false and ${q}`,
    fields: `files(${FILE_FIELDS})`,
    orderBy: 'viewedByMeTime desc',
  });

  const [folders, files] = await Promise.all([
    list(`mimeType = '${FOLDER_MIME}'`, 8),
    list(`mimeType != '${FOLDER_MIME}'`, 20),
  ]);

  return {
    folders: (folders.data.files || []).map(shapeFile),
    files: (files.data.files || []).map(shapeFile),
  };
};

// Download a file's thumbnail image using the user's token
// (Google's thumbnail links need authorisation for private files).
export const getThumbnail = async (drive, oauth2Client, fileId) => {
  const { data } = await drive.files.get({ fileId, fields: 'thumbnailLink' });
  if (!data.thumbnailLink) return null;

  const url = data.thumbnailLink.replace(/=s\d+$/, '=s400'); // a bit bigger than default
  const { token } = await oauth2Client.getAccessToken();
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) return null;

  return {
    contentType: response.headers.get('content-type') || 'image/jpeg',
    body: Buffer.from(await response.arrayBuffer()),
  };
};

// The signed-in Google user for this browser (cached in the session).
export const getSessionUser = async (req) => {
  if (req.session.googleUser?.emailAddress) return req.session.googleUser;
  const { drive } = getDriveClient(req);
  const { data } = await drive.about.get({ fields: 'user(displayName,emailAddress)' });
  req.session.googleUser = data.user;
  return data.user;
};

// Fresh details for specific files, straight from Google (never trust the browser).
// Files that no longer exist or can't be read are skipped.
export const getFilesMetadata = async (drive, ids) => {
  const results = [];
  for (let i = 0; i < ids.length; i += 10) { // 10 requests at a time
    const batch = ids.slice(i, i + 10).map((fileId) => drive.files
      .get({ fileId, fields: 'id,name,mimeType,size,quotaBytesUsed,modifiedTime,webViewLink,trashed' })
      .then(({ data }) => data)
      .catch(() => null));
    results.push(...(await Promise.all(batch)));
  }

  return results
    .filter((f) => f && !f.trashed)
    .map((f) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      // Google Docs/Sheets have no "size"; fall back to the storage they use (often 0).
      size: Number(f.size ?? f.quotaBytesUsed ?? 0),
      modifiedTime: f.modifiedTime,
      webViewLink: f.webViewLink,
    }));
};

// Count every folder in the connected Drive (not in the bin).
// Paged in chunks of 1000; cached for 5 minutes per user because it can be slow.
const folderCountCache = new Map(); // email -> { at, value }
const FOLDER_CACHE_MS = 5 * 60 * 1000;
const MAX_PAGES = 30; // safety cap: 30,000 folders

export const countFolders = async (drive, email, { fresh = false } = {}) => {
  const cached = folderCountCache.get(email);
  if (!fresh && cached && Date.now() - cached.at < FOLDER_CACHE_MS) return cached.value;

  let total = 0;
  let hidden = 0;
  let pageToken;
  let pages = 0;

  do {
    // eslint-disable-next-line no-await-in-loop
    const { data } = await drive.files.list({
      q: `mimeType = '${FOLDER_MIME}' and trashed = false`,
      pageSize: 1000,
      pageToken,
      fields: 'nextPageToken, files(name)',
    });
    for (const f of data.files || []) {
      if (isJunk(f.name)) hidden += 1;
      else total += 1;
    }
    pageToken = data.nextPageToken;
    pages += 1;
  } while (pageToken && pages < MAX_PAGES);

  const value = {
    total, hidden, capped: Boolean(pageToken), countedAt: new Date().toISOString(),
  };
  folderCountCache.set(email, { at: Date.now(), value });
  return value;
};
