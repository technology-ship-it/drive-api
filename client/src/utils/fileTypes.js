// Shared helpers for describing Google Drive file types.
const TYPE_INFO = {
  'application/vnd.google-apps.folder': { label: 'Folder', kind: 'folder' },
  'application/vnd.google-apps.spreadsheet': { label: 'Google Sheet', kind: 'spreadsheet' },
  'application/vnd.google-apps.document': { label: 'Google Doc', kind: 'document' },
  'application/vnd.google-apps.presentation': { label: 'Google Slides', kind: 'presentation' },
  'application/pdf': { label: 'PDF', kind: 'pdf' },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { label: 'Excel', kind: 'spreadsheet' },
  'application/vnd.ms-excel': { label: 'Excel', kind: 'spreadsheet' },
  'text/csv': { label: 'CSV', kind: 'spreadsheet' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { label: 'Word', kind: 'document' },
  'application/msword': { label: 'Word', kind: 'document' },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': { label: 'PowerPoint', kind: 'presentation' },
};

// Colour per kind, used for icons and badges.
export const KIND_STYLES = {
  folder: 'text-amber-500 bg-amber-50',
  spreadsheet: 'text-emerald-600 bg-emerald-50',
  document: 'text-blue-600 bg-blue-50',
  presentation: 'text-orange-600 bg-orange-50',
  pdf: 'text-red-600 bg-red-50',
  image: 'text-purple-600 bg-purple-50',
  video: 'text-rose-600 bg-rose-50',
  other: 'text-slate-500 bg-slate-100',
};

export const fileKind = (mimeType = '') =>
  TYPE_INFO[mimeType]?.kind
  || (mimeType.startsWith('image/') ? 'image' : mimeType.startsWith('video/') ? 'video' : 'other');

export const friendlyType = (mimeType = '') => {
  if (TYPE_INFO[mimeType]) return TYPE_INFO[mimeType].label;
  if (mimeType.startsWith('image/')) return 'Image';
  if (mimeType.startsWith('video/')) return 'Video';
  return mimeType.split('/').pop().replace('vnd.google-apps.', 'Google ');
};

// Kinds the AI analysis can read.
export const isAnalysable = (mimeType) =>
  ['spreadsheet', 'document', 'pdf', 'presentation'].includes(fileKind(mimeType));

// Hidden/system/developer folders that clutter a business Drive.
const JUNK_NAMES = new Set(['node_modules', '__pycache__', 'venv', 'dist', 'build', 'Thumbs.db', 'desktop.ini']);
export const isJunk = (name = '') => name.startsWith('.') || name.startsWith('~$') || JUNK_NAMES.has(name);

// "You opened • 12 Nov" style line, like Google Drive's suggested files.
export const activityTime = (file) => {
  const mine = file.modifiedByMeTime ? new Date(file.modifiedByMeTime) : null;
  const viewed = file.viewedByMeTime ? new Date(file.viewedByMeTime) : null;
  if (mine && (!viewed || mine >= viewed - 60_000)) return { verb: 'You modified', time: file.modifiedByMeTime };
  if (viewed) return { verb: 'You opened', time: file.viewedByMeTime };
  return { verb: file.lastModifiedBy ? `${file.lastModifiedBy} modified` : 'Modified', time: file.modifiedTime };
};
