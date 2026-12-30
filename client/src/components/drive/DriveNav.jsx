// Left menu inside the Drive page (Home, My Drive, Shared, Recent, ...).
import { Link } from 'react-router-dom';
import {
  HomeIcon, DriveIcon, UsersIcon, ClockIcon, StarIcon, TrashIcon, CloudIcon, SparkIcon,
} from '../Icons.jsx';
import { formatBytes } from '../../utils/format.js';

export const DRIVE_VIEWS = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'mydrive', label: 'My Drive', icon: DriveIcon, gap: true },
  { id: 'shared', label: 'Shared with me', icon: UsersIcon, gap: true },
  { id: 'recent', label: 'Recent', icon: ClockIcon },
  { id: 'starred', label: 'Starred', icon: StarIcon },
  { id: 'bin', label: 'Bin', icon: TrashIcon, gap: true },
  { id: 'storage', label: 'Storage', icon: CloudIcon },
];

export default function DriveNav({ view, onChange, quota, queueCount }) {
  const usage = quota?.usage ? Number(quota.usage) : null;
  const limit = quota?.limit ? Number(quota.limit) : null;
  const pct = usage != null && limit ? Math.min(100, (usage / limit) * 100) : null;

  return (
    <nav className="w-56 shrink-0">
      <ul className="space-y-0.5">
        {DRIVE_VIEWS.map(({ id, label, icon: Icon, gap }) => (
          <li key={id} className={gap ? 'pt-3' : ''}>
            <button
              onClick={() => onChange(id)}
              className={`flex w-full items-center gap-4 rounded-full px-4 py-2 text-sm ${
                view === id
                  ? 'bg-indigo-100 font-semibold text-indigo-900'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <Icon width={18} height={18} />
              {label}
            </button>
          </li>
        ))}
      </ul>

      {usage != null && (
        <div className="mt-5 px-4">
          {pct != null && (
            <div className="h-1 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full ${pct >= 90 ? 'bg-red-500' : pct >= 75 ? 'bg-amber-500' : 'bg-indigo-500'}`}
                style={{ width: `${Math.max(pct, 1)}%` }}
              />
            </div>
          )}
          <p className="mt-2 text-xs text-slate-600">
            {formatBytes(usage)}{limit ? ` of ${formatBytes(limit)}` : ''} used
          </p>
        </div>
      )}

      <Link
        to="/files"
        className="mt-5 flex items-center gap-3 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
      >
        <SparkIcon width={16} height={16} />
        <span className="flex-1">Analysis list</span>
        {queueCount > 0 && (
          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs text-white">{queueCount}</span>
        )}
      </Link>
    </nav>
  );
}
