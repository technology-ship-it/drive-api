// The "⋮" menu on every file and folder.
import { useCallback, useRef, useState } from 'react';
import useClickOutside from '../../hooks/useClickOutside.js';
import { isAnalysable } from '../../utils/fileTypes.js';
import {
  DotsIcon, ExternalIcon, PlusIcon, CheckIcon, LinkIcon, FolderIcon,
} from '../Icons.jsx';

export default function FileMenu({ file, queue, onOpenFolder, onNotice, className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  const inQueue = queue?.has(file.id);
  const canAnalyse = !file.isFolder && isAnalysable(file.mimeType);

  const run = (fn) => (e) => {
    e.stopPropagation();
    fn();
    setOpen(false);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(file.webViewLink);
      onNotice?.('Link copied to clipboard.');
    } catch {
      onNotice?.('Could not copy the link.', 'error');
    }
  };

  const item = 'flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-100';

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        className="rounded-full p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
        aria-label={`More actions for ${file.name}`}
      >
        <DotsIcon width={18} height={18} />
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-30 w-56 rounded-lg border border-slate-200 bg-white py-1.5 shadow-lg">
          {file.isFolder && onOpenFolder && (
            <button onClick={run(() => onOpenFolder(file))} className={item}>
              <FolderIcon width={16} height={16} /> Open folder
            </button>
          )}
          {file.webViewLink && (
            <button onClick={run(() => window.open(file.webViewLink, '_blank', 'noreferrer'))} className={item}>
              <ExternalIcon width={16} height={16} /> Open in Google Drive
            </button>
          )}
          {canAnalyse && queue && (
            <button
              onClick={run(async () => {
                const ok = await (inQueue ? queue.remove(file.id) : queue.add([file]));
                if (!ok) onNotice?.('Could not update the analysis list. Please try again.', 'error');
                else onNotice?.(inQueue ? `Removed “${file.name}” from analysis.` : `Added “${file.name}” to analysis.`);
              })}
              className={item}
            >
              {inQueue ? <CheckIcon width={16} height={16} /> : <PlusIcon width={16} height={16} />}
              {inQueue ? 'Remove from analysis' : 'Add to analysis'}
            </button>
          )}
          {file.webViewLink && (
            <button onClick={run(copyLink)} className={item}>
              <LinkIcon width={16} height={16} /> Copy link
            </button>
          )}
        </div>
      )}
    </div>
  );
}
