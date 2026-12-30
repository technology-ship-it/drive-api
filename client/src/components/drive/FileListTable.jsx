// List layout: Name · Owner · Last modified · Size · ⋮
import FileTypeIcon from '../FileTypeIcon.jsx';
import FileMenu from './FileMenu.jsx';
import { StarIcon } from '../Icons.jsx';
import { isAnalysable, activityTime } from '../../utils/fileTypes.js';
import { formatBytes, formatShortDate } from '../../utils/format.js';

export default function FileListTable({
  files, selected, onToggle, onToggleAll, onOpenFolder, queue, onNotice, showActivity = false,
}) {
  if (files.length === 0) return null;
  const selectable = files.filter((f) => !f.isFolder && isAnalysable(f.mimeType));
  const allSelected = selectable.length > 0 && selectable.every((f) => selected.has(f.id));

  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b border-slate-200 text-xs text-slate-500">
        <tr>
          <th className="w-10 py-2.5 pl-2">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={() => onToggleAll(allSelected ? [] : selectable.map((f) => f.id))}
              disabled={selectable.length === 0}
              className="h-4 w-4 accent-indigo-600"
              aria-label="Select all analysable files"
            />
          </th>
          <th className="py-2.5 font-medium">Name</th>
          <th className="py-2.5 font-medium">Owner</th>
          <th className="py-2.5 font-medium">{showActivity ? 'Activity' : 'Last modified'}</th>
          <th className="py-2.5 font-medium">File size</th>
          <th className="w-12 py-2.5" />
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {files.map((file) => {
          const canSelect = !file.isFolder && isAnalysable(file.mimeType);
          const isSelected = selected.has(file.id);
          const { verb, time } = activityTime(file);
          const open = () => (file.isFolder
            ? onOpenFolder(file)
            : window.open(file.webViewLink, '_blank', 'noreferrer'));

          return (
            <tr
              key={file.id}
              onDoubleClick={open}
              className={isSelected ? 'bg-indigo-50' : 'hover:bg-slate-50'}
            >
              <td className="py-2 pl-2">
                {canSelect && (
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggle(file.id)}
                    className="h-4 w-4 accent-indigo-600"
                    aria-label={`Select ${file.name}`}
                  />
                )}
              </td>
              <td className="max-w-md py-2">
                <button onClick={open} className="flex max-w-full items-center gap-3 text-left text-slate-900 hover:text-indigo-600">
                  <FileTypeIcon mimeType={file.mimeType} size={18} />
                  <span className="truncate font-medium" title={file.name}>{file.name}</span>
                  {file.starred && <StarIcon width={14} height={14} className="shrink-0 fill-amber-400 text-amber-400" />}
                  {queue?.has(file.id) && (
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      In analysis
                    </span>
                  )}
                </button>
              </td>
              <td className="py-2 text-slate-600">{file.ownedByMe ? 'me' : file.owner || '—'}</td>
              <td className="py-2 text-slate-600">
                {showActivity ? `${verb} • ${formatShortDate(time)}` : formatShortDate(file.modifiedTime)}
              </td>
              <td className="py-2 text-slate-600">{file.isFolder ? '—' : formatBytes(file.size)}</td>
              <td className="py-1">
                <FileMenu file={file} queue={queue} onOpenFolder={onOpenFolder} onNotice={onNotice} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
