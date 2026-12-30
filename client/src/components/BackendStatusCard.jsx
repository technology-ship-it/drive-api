// Shows the live result of GET /health and GET /api/test.
import Card from './Card.jsx';
import StatusBadge from './StatusBadge.jsx';
import { RefreshIcon } from './Icons.jsx';
import { useBackend } from '../context/BackendStatusContext.jsx';
import { API_URL } from '../services/api.js';
import { formatTime } from '../utils/format.js';

export default function BackendStatusCard() {
  const { status, health, testMessage, error, lastChecked, checkConnection } = useBackend();

  return (
    <Card
      title="Backend Connection"
      action={
        <button
          onClick={checkConnection}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshIcon width={14} height={14} /> Check again
        </button>
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-base font-medium text-slate-900">
          Backend Status: {status === 'connected' ? 'Connected' : status === 'checking' ? 'Checking…' : 'Not connected'}
        </p>
        <StatusBadge status={status} />
      </div>

      {status === 'connected' && (
        <div className="mt-4 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
          <p className="font-semibold">✅ {testMessage}</p>
          <p className="mt-1">{health?.message}</p>
        </div>
      )}

      {status === 'disconnected' && (
        <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">
          <p className="font-semibold">❌ {error}</p>
          <p className="mt-2">To fix it:</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5">
            <li>Open a VS Code terminal and run <code className="rounded bg-red-100 px-1">cd server</code></li>
            <li>Run <code className="rounded bg-red-100 px-1">npm run dev</code></li>
            <li>Wait for “Company AI Backend running”, then click “Check again”.</li>
          </ol>
        </div>
      )}

      <dl className="mt-4 grid grid-cols-4 gap-x-4 gap-y-2 text-sm">
        <div>
          <dt className="text-slate-500">API URL</dt>
          <dd className="font-medium text-slate-900">{API_URL}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Environment</dt>
          <dd className="font-medium text-slate-900">{health?.environment ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Database</dt>
          <dd className="font-medium text-slate-900">{health?.database ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Last checked</dt>
          <dd className="font-medium text-slate-900">{lastChecked ? formatTime(lastChecked) : '—'}</dd>
        </div>
      </dl>
    </Card>
  );
}
