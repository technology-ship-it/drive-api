// Groups Google Drive MIME types into the categories the app counts.
const KINDS = {
  'application/vnd.google-apps.folder': 'folder',
  'application/vnd.google-apps.spreadsheet': 'spreadsheet',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'spreadsheet',
  'application/vnd.ms-excel': 'spreadsheet',
  'text/csv': 'spreadsheet',
  'application/vnd.google-apps.document': 'document',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'document',
  'application/msword': 'document',
  'application/pdf': 'pdf',
  'application/vnd.google-apps.presentation': 'presentation',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'presentation',
};

export const fileKind = (mimeType = '') => KINDS[mimeType]
  || (mimeType.startsWith('image/') ? 'image' : mimeType.startsWith('video/') ? 'video' : 'other');

// Only these kinds can be analysed by the AI.
export const isAnalysable = (mimeType) =>
  ['spreadsheet', 'document', 'pdf', 'presentation'].includes(fileKind(mimeType));

// Hidden/system/developer folders (same rule as the "Clean view" in the UI).
const JUNK_NAMES = new Set(['node_modules', '__pycache__', 'venv', 'dist', 'build', 'Thumbs.db', 'desktop.ini']);
export const isJunk = (name = '') => name.startsWith('.') || name.startsWith('~$') || JUNK_NAMES.has(name);
