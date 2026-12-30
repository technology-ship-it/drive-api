import {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import Card from '../components/Card.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import DriveNav, { DRIVE_VIEWS } from '../components/drive/DriveNav.jsx';
import DriveSearch from '../components/drive/DriveSearch.jsx';
import FolderTile from '../components/drive/FolderTile.jsx';
import FileCard from '../components/drive/FileCard.jsx';
import FileListTable from '../components/drive/FileListTable.jsx';
import {
  DriveIcon, RefreshIcon, GridIcon, ListIcon, PlusIcon, EyeOffIcon,
  ChevronDownIcon, ChevronRightIcon,
} from '../components/Icons.jsx';
import {
  DRIVE_AUTH_URL, getDriveStatus, getDriveFiles, getDriveHome, disconnectDrive,
} from '../services/driveService.js';
import useAnalysisQueue from '../hooks/useAnalysisQueue.js';
import { isJunk } from '../utils/fileTypes.js';

// Messages for the ?error=... value Google/backend sends back
const ERROR_MESSAGES = {
  not_configured: 'Google credentials are missing. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to server/.env, then restart the backend.',
  access_denied: 'You cancelled the Google sign-in. Click "Connect Google Drive" to try again.',
  invalid_state: 'The sign-in link expired or was opened in another browser. Please try again.',
  token_exchange_failed: 'Google sign-in failed. Check the Client ID, Client Secret and Redirect URI in server/.env.',
};

const TYPE_FILTERS = [
  { id: 'all', label: 'All types' },
  { id: 'folder', label: 'Folders' },
  { id: 'spreadsheet', label: 'Sheets & Excel' },
  { id: 'document', label: 'Docs & Word' },
  { id: 'pdf', label: 'PDFs' },
  { id: 'presentation', label: 'Slides' },
  { id: 'image', label: 'Images' },
  { id: 'video', label: 'Videos' },
];

const SORTS = [
  { id: 'name', label: 'Name (A–Z)' },
  { id: 'name_desc', label: 'Name (Z–A)' },
  { id: 'modified', label: 'Last modified' },
  { id: 'modified_asc', label: 'Oldest modified' },
  { id: 'opened', label: 'Last opened by me' },
  { id: 'size', label: 'File size' },
];

// Views whose order is fixed by the backend.
const FIXED_ORDER_VIEWS = ['recent', 'storage'];

// A value remembered in localStorage.
function useStoredState(key, initial) {
  const [value, setValue] = useState(() => {
    const saved = localStorage.getItem(key);
    return saved === null ? initial : JSON.parse(saved);
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, setValue];
}

export default function GoogleDrive() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [status, setStatus] = useState(null); // { configured, connected, user }
  const [statusError, setStatusError] = useState('');
  const [notice, setNotice] = useState(null); // { type: 'success' | 'error', text }

  // Browser state
  const [view, setView] = useState('home');
  const [path, setPath] = useState([]); // folders opened inside the current view
  const [search, setSearch] = useState(''); // submitted search ("See all results")
  const [typeFilter, setTypeFilter] = useState('all');
  const [sort, setSort] = useState('name');
  const [layout, setLayout] = useStoredState('drive.layout', 'grid');
  const [hideJunk, setHideJunk] = useStoredState('drive.hideJunk', true);
  const [showFolders, setShowFolders] = useState(true);
  const [showFiles, setShowFiles] = useState(true);
  const [selected, setSelected] = useState(() => new Set());

  // Data
  const [home, setHome] = useState(null); // { folders, files }
  const [files, setFiles] = useState([]);
  const [nextPageToken, setNextPageToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const queue = useAnalysisQueue();
  const currentFolder = path[path.length - 1] || null;
  const isHome = view === 'home' && !search && !currentFolder;
  const viewLabel = DRIVE_VIEWS.find((v) => v.id === view).label;

  const showNotice = useCallback((text, type = 'success') => setNotice({ type, text }), []);

  // Auto-hide success messages after 4 seconds.
  useEffect(() => {
    if (notice?.type !== 'success') return undefined;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  // Read ?connected=1 or ?error=... after Google redirects back, then clean the URL.
  useEffect(() => {
    const err = searchParams.get('error');
    if (searchParams.get('connected')) showNotice('Google Drive connected successfully!');
    else if (err) showNotice(ERROR_MESSAGES[err] || `Google sign-in error: ${err}`, 'error');
    if (searchParams.toString()) setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams, showNotice]);

  const loadStatus = useCallback(async () => {
    try {
      setStatus(await getDriveStatus());
      setStatusError('');
    } catch (err) {
      setStatusError(err.message);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  // The analysis list belongs to the Google account, so reload it when that changes.
  const { reload: reloadQueue } = queue;
  useEffect(() => {
    if (status) reloadQueue();
  }, [status?.connected, status?.user?.emailAddress, reloadQueue]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async (pageToken) => {
    const id = ++requestId.current; // ignore replies to older requests
    setLoading(true);
    setError('');
    try {
      if (isHome) {
        const data = await getDriveHome();
        if (id === requestId.current) setHome(data);
      } else {
        const data = await getDriveFiles({
          folderId: currentFolder?.id,
          pageToken,
          search,
          type: typeFilter,
          view: view === 'home' ? 'mydrive' : view,
          sort,
        });
        if (id !== requestId.current) return;
        setFiles((prev) => (pageToken ? [...prev, ...data.files] : data.files));
        setNextPageToken(data.nextPageToken);
      }
    } catch (err) {
      if (id === requestId.current) setError(err.message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [isHome, currentFolder?.id, search, typeFilter, view, sort]);

  // Reload whenever we are connected or the view / folder / filters change.
  useEffect(() => {
    if (!status?.connected) return;
    setSelected(new Set());
    if (!isHome) setFiles([]);
    load();
  }, [status?.connected, load, isHome]);

  const clean = useCallback((list = []) => (hideJunk ? list.filter((f) => !isJunk(f.name)) : list), [hideJunk]);

  const visible = useMemo(() => clean(isHome ? home?.files : files), [clean, isHome, home, files]);
  const visibleFolders = useMemo(
    () => (isHome ? clean(home?.folders) : visible.filter((f) => f.isFolder)),
    [isHome, clean, home, visible]
  );
  const visibleFiles = useMemo(() => visible.filter((f) => !f.isFolder), [visible]);
  const hiddenCount = (isHome
    ? (home?.files?.length || 0) + (home?.folders?.length || 0) - visible.length - visibleFolders.length
    : files.length - visible.length);

  // ---------- Actions ----------
  const changeView = (id) => {
    setView(id);
    setPath([]);
    setSearch('');
    setTypeFilter('all');
  };

  const openFolder = (folder) => {
    if (view === 'bin') return; // trashed folders can't be browsed
    const crumb = { id: folder.id, name: folder.name };
    if (isHome || search) {
      // From Home or search results, jump into the folder under "My Drive".
      if (view === 'home') setView('mydrive');
      setPath([crumb]);
      setSearch('');
    } else {
      setPath((p) => [...p, crumb]);
    }
  };

  const toggleSelect = (id) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

  const addSelectedToQueue = async () => {
    const picked = visible.filter((f) => selected.has(f.id));
    const result = await queue.add(picked);
    if (!result) {
      showNotice('Could not add files to the analysis list. Please try again.', 'error');
      return;
    }
    setSelected(new Set());
    showNotice(result.added === 1 ? '1 file added to the analysis list.' : `${result.added} files added to the analysis list.`);
  };

  const handleConnect = () => {
    window.location.href = DRIVE_AUTH_URL; // full page redirect to Google
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect Google Drive? You can reconnect at any time.')) return;
    await disconnectDrive();
    setFiles([]);
    setHome(null);
    setPath([]);
    showNotice('Google Drive disconnected.');
    loadStatus();
  };

  // ---------- Not connected yet ----------
  if (!status?.connected) {
    return (
      <div className="space-y-6">
        <PageTitle />
        <Notice notice={notice} onClose={() => setNotice(null)} />
        <Card title="Connection">
          {statusError ? (
            <p className="text-sm text-red-700">❌ {statusError}</p>
          ) : !status ? (
            <p className="text-sm text-slate-500">Checking Google Drive connection…</p>
          ) : (
            <div className="flex items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <span className="rounded-lg bg-amber-50 p-3 text-amber-600">
                  <DriveIcon width={24} height={24} />
                </span>
                <div>
                  <StatusBadge status="inactive" />
                  <p className="mt-1.5 text-sm text-slate-500">
                    {status.configured
                      ? 'Not connected yet. Click the button to sign in with Google.'
                      : 'Google credentials are not set in server/.env yet.'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleConnect}
                disabled={!status.configured}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Connect Google Drive
              </button>
            </div>
          )}
        </Card>
      </div>
    );
  }

  // ---------- Connected: Drive-style browser ----------
  const user = status.user;
  const layoutToggle = <LayoutToggle layout={layout} onChange={setLayout} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <PageTitle />
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
              {(user?.displayName || '?')[0].toUpperCase()}
            </span>
            <div className="leading-tight">
              <p className="text-sm font-medium text-slate-800">{user?.displayName}</p>
              <p className="text-xs text-slate-500">{user?.emailAddress}</p>
            </div>
          </div>
          <button
            onClick={handleDisconnect}
            className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Disconnect
          </button>
        </div>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <div className="flex gap-5">
        <DriveNav view={view} onChange={changeView} quota={user?.storageQuota} queueCount={queue.queue.length} />

        <main className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <DriveSearch value={search} onSubmit={setSearch} onOpenFolder={openFolder} />

          {/* Title row */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            {search ? (
              <h3 className="text-2xl text-slate-800">
                Search results <span className="text-slate-500">for “{search}”</span>
              </h3>
            ) : isHome ? (
              <h3 className="text-2xl text-slate-800">Welcome to Drive</h3>
            ) : (
              <nav className="flex flex-wrap items-center gap-1 text-2xl text-slate-800">
                {[{ id: null, name: viewLabel }, ...path].map((crumb, i) => (
                  <span key={crumb.id ?? 'root'} className="flex items-center gap-1">
                    {i > 0 && <ChevronRightIcon width={20} height={20} className="text-slate-400" />}
                    <button
                      onClick={() => setPath((p) => p.slice(0, i))}
                      disabled={i === path.length}
                      className="rounded-full px-2 py-0.5 hover:bg-slate-100 disabled:hover:bg-transparent"
                    >
                      {crumb.name}
                    </button>
                  </span>
                ))}
              </nav>
            )}
            <button
              onClick={() => load()}
              className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
              title="Refresh"
              aria-label="Refresh"
            >
              <RefreshIcon width={18} height={18} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          {/* Filters (not on Home) */}
          {!isHome && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className={`rounded-lg border px-3 py-1.5 text-sm ${
                  typeFilter !== 'all' ? 'border-indigo-200 bg-indigo-50 text-indigo-800' : 'border-slate-300 bg-white text-slate-700'
                }`}
                aria-label="File type"
              >
                {TYPE_FILTERS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                disabled={Boolean(search) || (FIXED_ORDER_VIEWS.includes(view) && !currentFolder)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 disabled:opacity-50"
                aria-label="Sort by"
                title={search ? 'Search results are sorted by relevance' : undefined}
              >
                {SORTS.map((s) => <option key={s.id} value={s.id}>Sort: {s.label}</option>)}
              </select>
              <CleanToggle hideJunk={hideJunk} onChange={setHideJunk} />
              {(typeFilter !== 'all') && (
                <button onClick={() => setTypeFilter('all')} className="text-sm font-medium text-indigo-600 hover:underline">
                  Clear filter
                </button>
              )}
              <div className="ml-auto">{layoutToggle}</div>
            </div>
          )}

          {/* Bulk action bar */}
          {selected.size > 0 && (
            <div className="mt-4 flex items-center justify-between rounded-full bg-indigo-50 px-4 py-2 text-sm text-indigo-900">
              <span className="font-medium">{selected.size} selected</span>
              <div className="flex items-center gap-2">
                <button onClick={() => setSelected(new Set())} className="rounded-full px-3 py-1 hover:bg-indigo-100">
                  Clear
                </button>
                <button
                  onClick={addSelectedToQueue}
                  className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 font-medium text-white hover:bg-indigo-700"
                >
                  <PlusIcon width={14} height={14} /> Add to analysis
                </button>
              </div>
            </div>
          )}

          {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">❌ {error}</p>}

          {/* ---------- Content ---------- */}
          {loading && (isHome ? !home : files.length === 0) ? (
            <LoadingSkeleton />
          ) : (
            <div className="mt-4 space-y-6">
              {/* Folders */}
              {visibleFolders.length > 0 && (isHome || layout === 'grid') && (
                <Section
                  title={isHome ? 'Suggested folders' : 'Folders'}
                  open={showFolders}
                  onToggle={() => setShowFolders((s) => !s)}
                >
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-4">
                    {visibleFolders.map((f) => (
                      <FolderTile key={f.id} folder={f} onOpen={openFolder} queue={queue} onNotice={showNotice} />
                    ))}
                  </div>
                </Section>
              )}

              {/* Files (list mode on non-home pages shows folders + files together) */}
              {(isHome || layout === 'grid' ? visibleFiles.length > 0 : visible.length > 0) && (
                <Section
                  title={isHome ? 'Suggested files' : 'Files'}
                  open={showFiles}
                  onToggle={() => setShowFiles((s) => !s)}
                  action={isHome ? layoutToggle : null}
                  hideTitle={!isHome && layout === 'list'}
                >
                  {layout === 'grid' ? (
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-4">
                      {visibleFiles.map((f) => (
                        <FileCard
                          key={f.id}
                          file={f}
                          queue={queue}
                          onNotice={showNotice}
                          selected={selected.has(f.id)}
                          onToggleSelect={toggleSelect}
                        />
                      ))}
                    </div>
                  ) : (
                    <FileListTable
                      files={isHome ? visibleFiles : visible}
                      selected={selected}
                      onToggle={toggleSelect}
                      onToggleAll={(ids) => setSelected(new Set(ids))}
                      onOpenFolder={openFolder}
                      queue={queue}
                      onNotice={showNotice}
                      showActivity={isHome || view === 'recent'}
                    />
                  )}
                </Section>
              )}

              {!loading && !error && visible.length === 0 && visibleFolders.length === 0 && (
                <EmptyState
                  search={search}
                  view={view}
                  filtered={typeFilter !== 'all'}
                  hiddenCount={hiddenCount}
                  onShowHidden={() => setHideJunk(false)}
                />
              )}

              {hideJunk && hiddenCount > 0 && visible.length + visibleFolders.length > 0 && (
                <p className="text-center text-xs text-slate-500">
                  {hiddenCount} system item{hiddenCount === 1 ? '' : 's'} (like .git, .bin) hidden by Clean view ·{' '}
                  <button onClick={() => setHideJunk(false)} className="font-medium text-indigo-600 hover:underline">Show</button>
                </p>
              )}

              {!isHome && nextPageToken && (
                <div className="text-center">
                  <button
                    onClick={() => load(nextPageToken)}
                    disabled={loading}
                    className="rounded-full border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {loading ? 'Loading…' : 'Load more'}
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

// ---------- Small building blocks ----------

function PageTitle() {
  return (
    <div>
      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Google Drive</h2>
      <p className="mt-1 text-sm text-slate-500">
        Browse your company Google Drive (read-only) and pick files for analysis.
      </p>
    </div>
  );
}

function Notice({ notice, onClose }) {
  if (!notice) return null;
  return (
    <div
      className={`flex items-start justify-between rounded-lg p-3.5 text-sm ${
        notice.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
      }`}
    >
      <p>{notice.type === 'success' ? '✅' : '❌'} {notice.text}</p>
      <button onClick={onClose} className="ml-4 font-medium opacity-70 hover:opacity-100">Dismiss</button>
    </div>
  );
}

function Section({ title, open, onToggle, action, hideTitle = false, children }) {
  if (hideTitle) return children;
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <button
          onClick={onToggle}
          className="-ml-2 flex items-center gap-2 rounded-full px-2 py-1 text-base font-medium text-slate-800 hover:bg-slate-100"
        >
          {open ? <ChevronDownIcon width={18} height={18} /> : <ChevronRightIcon width={18} height={18} />}
          {title}
        </button>
        {action}
      </div>
      {open && children}
    </section>
  );
}

function LayoutToggle({ layout, onChange }) {
  return (
    <div className="flex overflow-hidden rounded-full border border-slate-400">
      {[{ id: 'list', Icon: ListIcon, label: 'List layout' }, { id: 'grid', Icon: GridIcon, label: 'Grid layout' }].map(({ id, Icon, label }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`px-3.5 py-1.5 ${layout === id ? 'bg-indigo-100 text-indigo-900' : 'text-slate-600 hover:bg-slate-100'}`}
          aria-label={label}
          aria-pressed={layout === id}
          title={label}
        >
          <Icon width={18} height={18} />
        </button>
      ))}
    </div>
  );
}

function CleanToggle({ hideJunk, onChange }) {
  return (
    <button
      onClick={() => onChange((h) => !h)}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm ${
        hideJunk ? 'border-indigo-200 bg-indigo-50 text-indigo-800' : 'border-slate-300 text-slate-700 hover:bg-slate-50'
      }`}
      title="Hide hidden and developer folders such as .git, .bin, node_modules"
    >
      <EyeOffIcon width={16} height={16} /> Clean view {hideJunk ? 'on' : 'off'}
    </button>
  );
}

function EmptyState({ search, view, filtered, hiddenCount, onShowHidden }) {
  let text = 'This folder is empty.';
  if (search) text = `No files found for “${search}”.`;
  else if (filtered) text = 'No files match this filter.';
  else if (view === 'starred') text = 'No starred files yet.';
  else if (view === 'shared') text = 'Nothing has been shared with you yet.';
  else if (view === 'bin') text = 'The bin is empty.';

  return (
    <div className="py-16 text-center">
      <span className="inline-flex rounded-full bg-slate-100 p-5 text-slate-400">
        <DriveIcon width={36} height={36} />
      </span>
      <p className="mt-4 text-sm font-medium text-slate-700">{text}</p>
      {hiddenCount > 0 && (
        <button onClick={onShowHidden} className="mt-2 text-sm font-medium text-indigo-600 hover:underline">
          Show {hiddenCount} hidden system item{hiddenCount === 1 ? '' : 's'}
        </button>
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="mt-6 space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-60 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
    </div>
  );
}
