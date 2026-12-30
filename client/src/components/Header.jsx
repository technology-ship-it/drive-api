import StatusBadge from './StatusBadge.jsx';
import { useBackend } from '../context/BackendStatusContext.jsx';

export default function Header() {
  const { status } = useBackend();

  return (
    <header className="print:hidden sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-6 backdrop-blur">
      <h1 className="text-lg font-semibold text-slate-900">Company AI Analyzer</h1>
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span>Backend:</span>
        <StatusBadge status={status} />
      </div>
    </header>
  );
}
