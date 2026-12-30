// Google Drive style file card: name + menu, big preview, "You opened • date".
import { useState } from 'react';
import FileTypeIcon from '../FileTypeIcon.jsx';
import FileMenu from './FileMenu.jsx';
import { StarIcon, CheckIcon } from '../Icons.jsx';
import { thumbnailUrl } from '../../services/driveService.js';
import { activityTime, isAnalysable } from '../../utils/fileTypes.js';
import { formatShortDate } from '../../utils/format.js';

export default function FileCard({
  file, queue, onNotice, selected = false, onToggleSelect,
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const { verb, time } = activityTime(file);
  const inQueue = queue?.has(file.id);
  const selectable = onToggleSelect && isAnalysable(file.mimeType);
  const initial = (file.ownedByMe ? 'Y' : file.owner?.[0] || '?').toUpperCase();

  return (
    <div
      onDoubleClick={() => file.webViewLink && window.open(file.webViewLink, '_blank', 'noreferrer')}
      className={`group relative flex flex-col overflow-hidden rounded-xl p-2 transition-colors ${
        selected ? 'bg-indigo-100 ring-2 ring-indigo-400' : 'bg-slate-100 hover:bg-slate-200/80'
      }`}
    >
      {/* Header */}
      <div className="flex items-center gap-2 py-1 pl-2">
        <FileTypeIcon mimeType={file.mimeType} size={18} />
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800" title={file.name}>{file.name}</p>
        {file.starred && <StarIcon width={14} height={14} className="shrink-0 fill-amber-400 text-amber-400" />}
        <FileMenu file={file} queue={queue} onNotice={onNotice} />
      </div>

      {/* Preview */}
      <button
        onClick={() => (selectable ? onToggleSelect(file.id) : window.open(file.webViewLink, '_blank', 'noreferrer'))}
        className="relative mt-1 flex h-40 items-center justify-center overflow-hidden rounded-lg bg-white"
        title={selectable ? 'Click to select · double-click to open' : 'Open in Google Drive'}
      >
        {file.hasThumbnail && !thumbFailed ? (
          <img
            src={thumbnailUrl(file.id)}
            alt=""
            loading="lazy"
            onError={() => setThumbFailed(true)}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <FileTypeIcon mimeType={file.mimeType} size={56} boxed />
        )}

        {selectable && (
          <span
            className={`absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded border-2 transition-opacity ${
              selected
                ? 'border-indigo-600 bg-indigo-600 text-white opacity-100'
                : 'border-slate-400 bg-white opacity-0 group-hover:opacity-100'
            }`}
          >
            {selected && <CheckIcon width={12} height={12} strokeWidth={3} />}
          </span>
        )}
        {inQueue && (
          <span className="absolute bottom-2 right-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-medium text-white shadow">
            In analysis
          </span>
        )}
      </button>

      {/* Footer */}
      <div className="flex items-center gap-2 px-2 pb-1 pt-2.5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-semibold text-white">
          {initial}
        </span>
        <p className="truncate text-xs text-slate-600">{verb} • {formatShortDate(time)}</p>
      </div>
    </div>
  );
}
