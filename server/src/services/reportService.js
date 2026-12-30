// Builds the "Drive report": scans every file the user can see once and
// turns it into counts, charts and lists. Cached per user for 10 minutes.
import { fileKind, isJunk } from '../utils/fileKinds.js';

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const MAX_PAGES = 25; // safety cap: 25,000 items
const CACHE_MS = 10 * 60 * 1000;
const STALE_DAYS = 365;
const cache = new Map(); // email -> { at, report }

const KIND_LABELS = {
  spreadsheet: 'Sheets & Excel',
  document: 'Docs & Word',
  pdf: 'PDF',
  presentation: 'Slides',
  image: 'Images',
  video: 'Videos',
  other: 'Other',
};

const slim = (f) => ({
  id: f.id,
  name: f.name,
  mimeType: f.mimeType,
  size: f.bytes,
  modifiedTime: f.modifiedTime,
  owner: f.ownedByMe ? 'me' : f.owners?.[0]?.displayName || 'Unknown',
  webViewLink: f.webViewLink,
});

const scanDrive = async (drive) => {
  const items = [];
  let pageToken;
  let pages = 0;
  do {
    // eslint-disable-next-line no-await-in-loop
    const { data } = await drive.files.list({
      q: 'trashed = false',
      pageSize: 1000,
      pageToken,
      fields: 'nextPageToken, files(id,name,mimeType,size,modifiedTime,ownedByMe,shared,owners(displayName,emailAddress),webViewLink)',
    });
    items.push(...(data.files || []));
    pageToken = data.nextPageToken;
    pages += 1;
  } while (pageToken && pages < MAX_PAGES);
  return { items, capped: Boolean(pageToken) };
};

const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export const buildReport = (items, { capped = false, storageQuota = null } = {}) => {
  const now = new Date();
  const staleBefore = now.getTime() - STALE_DAYS * 24 * 60 * 60 * 1000;

  // Last 12 months, oldest first, so the chart reads left -> right.
  const months = [];
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: monthKey(d),
      label: d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }),
      files: 0,
    });
  }
  const monthIndex = new Map(months.map((m, i) => [m.key, i]));

  const kinds = new Map(); // kind -> { count, size }
  const dupGroups = new Map(); // name|size|mime -> files
  const sharers = new Map(); // owner name -> count
  const files = [];
  const stale = [];
  let folders = 0;
  let systemItems = 0;
  let ownedByMe = 0;
  let sharedWithMe = 0;
  let sharedByMe = 0;
  let totalSize = 0;
  let staleSize = 0;

  for (const raw of items) {
    if (isJunk(raw.name)) {
      systemItems += 1;
      continue; // same rule as Clean view: .git, .bin, node_modules...
    }
    if (raw.mimeType === FOLDER_MIME) {
      folders += 1;
      continue;
    }

    const f = { ...raw, bytes: raw.size ? Number(raw.size) : 0 };
    files.push(f);
    totalSize += f.bytes;

    const kind = fileKind(f.mimeType);
    const k = kinds.get(kind) || { count: 0, size: 0 };
    k.count += 1;
    k.size += f.bytes;
    kinds.set(kind, k);

    if (f.ownedByMe) {
      ownedByMe += 1;
      if (f.shared) sharedByMe += 1;
    } else {
      sharedWithMe += 1;
      const who = f.owners?.[0]?.displayName || 'Unknown';
      sharers.set(who, (sharers.get(who) || 0) + 1);
    }

    const modified = new Date(f.modifiedTime);
    const mi = monthIndex.get(monthKey(modified));
    if (mi !== undefined) months[mi].files += 1;
    if (modified.getTime() < staleBefore) {
      stale.push(f);
      staleSize += f.bytes;
    }

    // Same name + same size + same type = very likely a duplicate copy.
    const key = `${f.name.toLowerCase()}|${f.bytes}|${f.mimeType}`;
    if (!dupGroups.has(key)) dupGroups.set(key, []);
    dupGroups.get(key).push(f);
  }

  const duplicates = [...dupGroups.values()]
    .filter((g) => g.length > 1)
    .map((g) => ({
      name: g[0].name,
      mimeType: g[0].mimeType,
      size: g[0].bytes,
      copies: g.length,
      wasted: g[0].bytes * (g.length - 1),
      files: g.slice(0, 5).map(slim),
    }))
    .sort((a, b) => b.wasted - a.wasted || b.copies - a.copies);

  return {
    generatedAt: now.toISOString(),
    capped,
    storageQuota,
    totals: {
      files: files.length,
      folders,
      systemItems,
      totalSize,
      ownedByMe,
      sharedWithMe,
      sharedByMe,
      staleFiles: stale.length,
      staleSize,
      duplicateGroups: duplicates.length,
      duplicateFiles: duplicates.reduce((n, d) => n + d.copies - 1, 0),
      duplicateWasted: duplicates.reduce((n, d) => n + d.wasted, 0),
    },
    byKind: [...kinds.entries()]
      .map(([kind, v]) => ({ kind, label: KIND_LABELS[kind] || kind, ...v }))
      .sort((a, b) => b.count - a.count),
    activity: months.map(({ key, label, files: n }) => ({ month: key, label, files: n })),
    largest: [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 10).map(slim),
    duplicates: duplicates.slice(0, 15),
    stale: stale.sort((a, b) => b.bytes - a.bytes).slice(0, 10).map(slim),
    topSharers: [...sharers.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
  };
};

export const getDriveReport = async (drive, email, { fresh = false, storageQuota } = {}) => {
  const hit = cache.get(email);
  if (!fresh && hit && Date.now() - hit.at < CACHE_MS) return { ...hit.report, cached: true };

  const { items, capped } = await scanDrive(drive);
  const report = buildReport(items, { capped, storageQuota });
  cache.set(email, { at: Date.now(), report });
  return { ...report, cached: false };
};
