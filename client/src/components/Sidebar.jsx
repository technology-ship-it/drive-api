import { NavLink } from 'react-router-dom';
import {
  DashboardIcon, FileIcon, DriveIcon, SparkIcon, ChatIcon, ReportIcon, SettingsIcon,
} from './Icons.jsx';
import useAnalysisQueue from '../hooks/useAnalysisQueue.js';

const links = [
  { to: '/', label: 'Dashboard', icon: DashboardIcon },
  { to: '/drive', label: 'Google Drive', icon: DriveIcon },
  { to: '/files', label: 'Files', icon: FileIcon },
  { to: '/analysis', label: 'AI Analysis', icon: SparkIcon },
  { to: '/chat', label: 'AI Chat', icon: ChatIcon },
  { to: '/reports', label: 'Reports', icon: ReportIcon },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

// Desktop sidebar: always visible on the left.
export default function Sidebar() {
  const { queue } = useAnalysisQueue();
  return (
    <aside className="print:hidden fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-slate-300">
      <div className="flex h-16 items-center gap-2.5 px-5">
        <img src="/favicon.svg" alt="" className="h-8 w-8" />
        <div className="leading-tight">
          <p className="text-sm font-semibold text-white">Company AI</p>
          <p className="text-xs text-slate-400">Analyzer</p>
        </div>
      </div>

      <nav className="mt-4 flex-1 space-y-1 px-3">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Icon />
            <span className="flex-1">{label}</span>
            {to === '/files' && queue.length > 0 && (
              <span className="rounded-full bg-indigo-500/80 px-2 py-0.5 text-xs text-white">{queue.length}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="m-3 rounded-lg bg-slate-800 p-3 text-xs text-slate-400">
        Phase 1 · Local setup
      </div>
    </aside>
  );
}
