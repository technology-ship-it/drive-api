// Small coloured pill showing Connected / Disconnected / Checking.
const styles = {
  connected: { dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', label: 'Connected' },
  disconnected: { dot: 'bg-red-500', pill: 'bg-red-50 text-red-700 ring-red-600/20', label: 'Disconnected' },
  checking: { dot: 'bg-amber-500 animate-pulse', pill: 'bg-amber-50 text-amber-700 ring-amber-600/20', label: 'Checking…' },
  inactive: { dot: 'bg-slate-400', pill: 'bg-slate-100 text-slate-600 ring-slate-500/20', label: 'Not connected' },
};

export default function StatusBadge({ status, label }) {
  const s = styles[status] || styles.inactive;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${s.pill}`}>
      <span className={`h-2 w-2 rounded-full ${s.dot}`} />
      {label || s.label}
    </span>
  );
}
