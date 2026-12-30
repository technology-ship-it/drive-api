// Saves each user's "analysis list" in server/data/analysis-list.json.
// DEVELOPMENT STORAGE: a simple JSON file, keyed by Google account email.
// When MongoDB is added this file is the only thing that needs replacing.
import fs from 'fs/promises';
import path from 'path';
import { fileKind } from '../utils/fileKinds.js';

const DATA_DIR = path.resolve('data');
const FILE = path.join(DATA_DIR, 'analysis-list.json');

let cache = null; // { [email]: Item[] }
let writing = Promise.resolve();

const load = async () => {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(FILE, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Could not read analysis list, starting empty:', err.message);
    cache = {};
  }
  return cache;
};

// Writes are queued so two quick changes never corrupt the file.
const save = () => {
  writing = writing.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(cache, null, 2));
    await fs.rename(tmp, FILE);
  }).catch((err) => console.error('Could not save analysis list:', err.message));
  return writing;
};

const keyFor = (email) => email.toLowerCase();

export const getList = async (email) => (await load())[keyFor(email)] || [];

// Add new items or refresh the details of ones already in the list.
export const upsertItems = async (email, items) => {
  const data = await load();
  const list = data[keyFor(email)] || [];
  const byId = new Map(list.map((item) => [item.id, item]));

  for (const item of items) {
    const existing = byId.get(item.id);
    byId.set(item.id, existing
      ? { ...existing, ...item, addedAt: existing.addedAt, status: existing.status, analysedAt: existing.analysedAt }
      : { ...item, addedAt: new Date().toISOString(), status: 'queued', analysedAt: null });
  }

  data[keyFor(email)] = [...byId.values()];
  await save();
  return data[keyFor(email)];
};

export const removeItems = async (email, ids) => {
  const data = await load();
  const drop = new Set(ids);
  data[keyFor(email)] = (data[keyFor(email)] || []).filter((item) => !drop.has(item.id));
  await save();
  return data[keyFor(email)];
};

export const clearList = async (email) => {
  const data = await load();
  data[keyFor(email)] = [];
  await save();
  return [];
};

// All the numbers the Files page and Dashboard show.
export const computeStats = (list) => {
  const byKind = { spreadsheet: 0, document: 0, pdf: 0, presentation: 0 };
  let totalSize = 0;
  let analysed = 0;

  for (const item of list) {
    const kind = fileKind(item.mimeType);
    if (kind in byKind) byKind[kind] += 1;
    totalSize += item.size || 0;
    if (item.status === 'analysed') analysed += 1;
  }

  return {
    total: list.length,
    analysed,
    queued: list.length - analysed,
    spreadsheets: byKind.spreadsheet,
    documents: byKind.document,
    pdfs: byKind.pdf,
    presentations: byKind.presentation,
    documentsAndPdf: byKind.document + byKind.pdf + byKind.presentation,
    totalSize,
  };
};
