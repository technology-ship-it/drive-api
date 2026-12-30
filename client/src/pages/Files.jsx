// Files picked on the Google Drive page for AI analysis.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '../components/Card.jsx';
import StatCard from '../components/StatCard.jsx';
import FileTypeIcon from '../components/FileTypeIcon.jsx';
import {
  FileIcon, SearchIcon, CloseIcon, TrashIcon, ExternalIcon, SparkIcon, DriveIcon, RefreshIcon,
} from '../components/Icons.jsx';
import useAnalysisQueue from '../hooks/useAnalysisQueue.js';
import { formatBytes, formatDateTime } from '../utils/format.js';
import { fileKind, friendlyType } from '../utils/fileTypes.js';

const KIND_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'spreadsheet', label: 'Sheets & Excel' },
  { id: 'document', label: 'Docs & Word' },
  { id: 'pdf', label: 'PDF' },
  { id: 'presentation', label: 'Slides' },
];

const SORTERS = {
  added: (a, b) => b.addedAt.localeCompare(a.addedAt),
  name: (a, b) => a.name.localeCompare(b.name),
  modified: (a, b) => (b.modifiedTime || '').localeCompare(a.modifiedTime || ''),
  size: (a, b) => (b.size || 0) - (a.size || 0),
};

export default function Files() {
  const {
    queue, stats, loading, error, connected, remove, clear, refresh, reload,
  } = useAnalysisQueue();
  const [refreshing, setRefreshing] = useState(false);

  // Always show the latest list when this page is opened.
  useEffect(() => {
    reload();
  }, [reload]);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('all');
  const [sort, setSort] = useState('added');
  const [selected, setSelected] = useState(() => new Set());

  const counts = useMemo(() => {
    const c = {};
    queue.forEach((f) => { c[fileKind(f.mimeType)] = (c[fileKind(f.mimeType)] || 0) + 1; });
    return c;
  }, [queue]);

  const handleRefresh = async () => {
    setRefreshing(true);
    const result = await refresh();
    setRefreshing(false);
    if (result) {
      setMessage(result.removed
        ? `Updated. ${result.removed} file(s) were deleted or moved to the bin in Drive and have been removed.`
        : 'File names and sizes are up to date with Google Drive.');
    }
  };

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return queue
      .filter((f) => kind === 'all' || fileKind(f.mimeType) === kind)
      .filter((f) => !term || f.name.toLowerCase().includes(term))
      .sort(SORTERS[sort]);
  }, [queue, search, kind, sort]);

  const allSelected = visible.length > 0 && visible.every((f) => selected.has(f.id));

  const toggle = (id) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

  const removeSelected = async () => {
    if (await remove([...selected])) setSelected(new Set());
  };

  const clearAll = async () => {
    if (window.confirm('Remove all files from the analysis list?') && await clear()) {
      setSelected(new Set());
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Files</h2>
          <p className="mt-1 text-sm text-slate-500">
            Files you picked from Google Drive for AI analysis.
          </p>
        </div>
        <div className="flex items-center gap-2">
        {queue.length > 0 && (
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            title="Re-read names and sizes from Google Drive"
          >
            <RefreshIcon width={16} height={16} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
        )}
        <Link
          to="/drive"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <DriveIcon width={16} height={16} /> Add files from Drive
        </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-start justify-between gap-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <p>❌ {error}</p>
          <button onClick={reload} className="shrink-0 font-medium underline hover:no-underline">Try again</button>
        </div>
      )}
      {message && (
        <div className="flex justify-between rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          <p>✅ {message}</p>
          <button onClick={() => setMessage('')} className="font-medium opacity-70 hover:opacity-100">Dismiss</button>
        </div>
      )}

      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Files in list"
          value={loading ? '…' : stats?.total ?? 0}
          hint={stats?.analysed ? `${stats.analysed} analysed · ${stats.queued} waiting` : 'Waiting for analysis'}
          icon={FileIcon}
        />
        <StatCard
          label="Spreadsheets"
          value={loading ? '…' : stats?.spreadsheets ?? 0}
          hint="Sheets, Excel & CSV"
          icon={FileIcon}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Documents & PDF"
          value={loading ? '…' : stats?.documentsAndPdf ?? 0}
          hint={stats ? `${stats.documents} docs · ${stats.pdfs} PDF · ${stats.presentations} slides` : 'Docs, Word, PDF & Slides'}
          icon={FileIcon}
          accent="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Total size"
          value={loading ? '…' : formatBytes(stats?.totalSize ?? 0)}
          hint="Google Docs/Sheets/Slides use no storage"
          icon={SparkIcon}
          accent="bg-purple-50 text-purple-600"
        />
      </div>

      <Card>
        {queue.length === 0 ? (
          <div className="py-12 text-center">
            <span className="inline-flex rounded-full bg-indigo-50 p-4 text-indigo-600">
              <FileIcon width={28} height={28} />
            </span>
            <p className="mt-4 text-sm font-medium text-slate-900">
              {loading ? 'Loading your analysis list…'
                : connected === false ? 'Google Drive is not connected'
                  : error ? 'Could not load your analysis list'
                    : 'No files selected yet'}
            </p>
            {!loading && !error && (
              <p className="mt-1 text-sm text-slate-500">
                {connected === false
                  ? 'Connect Google Drive to see and build your analysis list.'
                  : <>Open Google Drive, open a file’s ⋮ menu and choose <span className="font-medium">Add to analysis</span>.</>}
              </p>
            )}
            <Link to="/drive" className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:underline">
              Go to Google Drive →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-64 flex-1">
                <SearchIcon width={16} height={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search selected files…"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-9 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100"
                    aria-label="Clear search"
                  >
                    <CloseIcon width={14} height={14} />
                  </button>
                )}
              </div>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
                aria-label="Sort by"
              >
                <option value="added">Recently added</option>
                <option value="name">Name (A–Z)</option>
                <option value="modified">Last modified</option>
                <option value="size">Size (largest)</option>
              </select>
              <button
                onClick={clearAll}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
              >
                Clear all
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {KIND_FILTERS.map((k) => {
                const n = k.id === 'all' ? queue.length : counts[k.id] || 0;
                return (
                  <button
                    key={k.id}
                    onClick={() => setKind(k.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${
                      kind === k.id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {k.label} <span className="opacity-60">{n}</span>
                  </button>
                );
              })}
            </div>

            {selected.size > 0 && (
              <div className="flex items-center justify-between rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white">
                <span>{selected.size} selected</span>
                <button
                  onClick={removeSelected}
                  className="inline-flex items-center gap-1.5 rounded-md bg-red-500 px-3 py-1 font-medium hover:bg-red-600"
                >
                  <TrashIcon width={14} height={14} /> Remove
                </button>
              </div>
            )}

            {visible.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No files match your search.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="w-8 py-2">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={() => setSelected(allSelected ? new Set() : new Set(visible.map((f) => f.id)))}
                        className="h-4 w-4 accent-indigo-600"
                        aria-label="Select all"
                      />
                    </th>
                    <th className="py-2 font-medium">Name</th>
                    <th className="py-2 font-medium">Type</th>
                    <th className="py-2 font-medium">Size</th>
                    <th className="py-2 font-medium">Last modified</th>
                    <th className="py-2 font-medium">Added</th>
                    <th className="py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((f) => (
                    <tr key={f.id} className={selected.has(f.id) ? 'bg-indigo-50/60' : 'hover:bg-slate-50'}>
                      <td className="py-2.5">
                        <input
                          type="checkbox"
                          checked={selected.has(f.id)}
                          onChange={() => toggle(f.id)}
                          className="h-4 w-4 accent-indigo-600"
                          aria-label={`Select ${f.name}`}
                        />
                      </td>
                      <td className="max-w-md py-2.5">
                        <span className="flex items-center gap-2 text-slate-900">
                          <FileTypeIcon mimeType={f.mimeType} />
                          <span className="truncate" title={f.name}>{f.name}</span>
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-500">{friendlyType(f.mimeType)}</td>
                      <td className="py-2.5 text-slate-500">{formatBytes(f.size)}</td>
                      <td className="py-2.5 text-slate-500">{f.modifiedTime ? formatDateTime(f.modifiedTime) : '—'}</td>
                      <td className="py-2.5 text-slate-500">{formatDateTime(f.addedAt)}</td>
                      <td className="py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          {f.webViewLink && (
                            <a
                              href={f.webViewLink}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                              title="Open in Google Drive"
                            >
                              <ExternalIcon width={15} height={15} />
                            </a>
                          )}
                          <button
                            onClick={() => remove(f.id)}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Remove from list"
                          >
                            <TrashIcon width={15} height={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <div className="flex items-center justify-between rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
              <p className="text-sm text-slate-600">
                AI analysis of these files arrives in <span className="font-medium">Phase 8</span>.
              </p>
              <button
                disabled
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg bg-slate-300 px-4 py-2 text-sm font-medium text-white"
              >
                <SparkIcon width={16} height={16} /> Analyse {queue.length} file{queue.length === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
