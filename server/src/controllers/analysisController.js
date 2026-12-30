// The user's list of Drive files picked for AI analysis.
import ApiError from '../utils/ApiError.js';
import { getDriveClient, getSessionUser, getFilesMetadata } from '../services/driveService.js';
import {
  getList, upsertItems, removeItems, clearList, computeStats,
} from '../services/analysisStore.js';
import { isAnalysable } from '../utils/fileKinds.js';

const MAX_ITEMS = 500;
const ID_PATTERN = /^[\w-]+$/;

const requireDrive = (req) => {
  if (!req.session.googleTokens) throw new ApiError(401, 'Connect Google Drive first');
};

// Validate a list of Drive file ids sent by the browser.
const readIds = (body) => {
  const ids = body?.ids;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 100) {
    throw new ApiError(400, 'Send between 1 and 100 file ids');
  }
  if (!ids.every((id) => typeof id === 'string' && ID_PATTERN.test(id))) {
    throw new ApiError(400, 'Invalid file id');
  }
  return [...new Set(ids)];
};

const reply = (res, list, extra = {}) => {
  const sorted = [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  res.json({ success: true, items: sorted, stats: computeStats(list), ...extra });
};

// GET /api/analysis
// Not being connected is a normal state here, so answer 200 with an empty list.
export const listItems = async (req, res) => {
  if (!req.session.googleTokens) {
    return res.json({
      success: true, connected: false, items: [], stats: computeStats([]),
    });
  }
  const user = await getSessionUser(req);
  return reply(res, await getList(user.emailAddress), { connected: true });
};

// POST /api/analysis  { ids: [...] }  -> add files (details are read from Google)
export const addItems = async (req, res) => {
  requireDrive(req);
  const ids = readIds(req.body);
  const user = await getSessionUser(req);
  const current = await getList(user.emailAddress);

  const { drive } = getDriveClient(req);
  const files = (await getFilesMetadata(drive, ids)).filter((f) => isAnalysable(f.mimeType));
  const newCount = files.filter((f) => !current.some((c) => c.id === f.id)).length;

  if (current.length + newCount > MAX_ITEMS) {
    throw new ApiError(400, `The analysis list can hold at most ${MAX_ITEMS} files`);
  }

  const list = await upsertItems(user.emailAddress, files);
  reply(res, list, { added: newCount, skipped: ids.length - files.length });
};

// POST /api/analysis/remove  { ids: [...] }
export const deleteItems = async (req, res) => {
  requireDrive(req);
  const ids = readIds(req.body);
  const user = await getSessionUser(req);
  reply(res, await removeItems(user.emailAddress, ids));
};

// DELETE /api/analysis  -> empty the list
export const clearItems = async (req, res) => {
  requireDrive(req);
  const user = await getSessionUser(req);
  reply(res, await clearList(user.emailAddress));
};

// POST /api/analysis/refresh  -> re-read names/sizes from Google, drop deleted files
export const refreshItems = async (req, res) => {
  requireDrive(req);
  const user = await getSessionUser(req);
  const current = await getList(user.emailAddress);
  if (current.length === 0) return reply(res, current, { removed: 0 });

  const { drive } = getDriveClient(req);
  const fresh = await getFilesMetadata(drive, current.map((c) => c.id));
  const freshIds = new Set(fresh.map((f) => f.id));
  const gone = current.filter((c) => !freshIds.has(c.id)).map((c) => c.id);

  if (gone.length) await removeItems(user.emailAddress, gone);
  const list = await upsertItems(user.emailAddress, fresh);
  return reply(res, list, { removed: gone.length });
};
