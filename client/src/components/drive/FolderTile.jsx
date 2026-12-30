// Grey folder "chip" like Google Drive's Suggested folders.
import { FolderIcon, UsersIcon } from '../Icons.jsx';
import FileMenu from './FileMenu.jsx';

export default function FolderTile({ folder, onOpen, queue, onNotice }) {
  const subtitle = !folder.ownedByMe && folder.owner ? `Owned by ${folder.owner}` : null;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(folder)}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(folder)}
      className="flex cursor-pointer items-center gap-3 rounded-xl bg-slate-100 py-3 pl-4 pr-2 transition-colors hover:bg-slate-200/80"
      title={folder.name}
    >
      {folder.ownedByMe === false
        ? <UsersIcon width={22} height={22} className="shrink-0 text-slate-600" />
        : <FolderIcon width={22} height={22} className="shrink-0 fill-amber-400 text-amber-500" />}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-800">{folder.name}</p>
        {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
      </div>
      <FileMenu file={folder} queue={queue} onOpenFolder={onOpen} onNotice={onNotice} />
    </div>
  );
}
