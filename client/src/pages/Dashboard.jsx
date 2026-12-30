import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import BackendStatusCard from '../components/BackendStatusCard.jsx';
import DriveConnectionCard from '../components/DriveConnectionCard.jsx';
import StatCard from '../components/StatCard.jsx';
import SalesChart from '../components/SalesChart.jsx';
import RecentActivity from '../components/RecentActivity.jsx';
import {
  FileIcon, FolderIcon, ServerIcon, SparkIcon, RefreshIcon,
} from '../components/Icons.jsx';
import { useBackend } from '../context/BackendStatusContext.jsx';
import { getDashboardSummary } from '../services/systemService.js';
import { formatNumber, formatBytes, formatTime } from '../utils/format.js';

export default function Dashboard() {
  const { status } = useBackend();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (fresh = false) => {
    setLoading(true);
    try {
      setSummary(await getDashboardSummary({ fresh }));
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load dashboard numbers from the backend once it is connected.
  useEffect(() => {
    if (status === 'connected') load();
  }, [status, load]);

  const driveConnected = summary?.googleDriveConnected;
  const analysis = summary?.analysis;
  const folders = summary?.folders;
  const show = (value) => (loading && !summary ? '…' : value);

  let folderHint = 'Connect Google Drive to count folders';
  if (summary?.countError) folderHint = summary.countError;
  else if (folders) {
    folderHint = folders.hidden
      ? `${formatNumber(folders.hidden)} system folders (.git, .bin…) not counted`
      : 'Folders in your Google Drive';
    if (folders.capped) folderHint += ' · showing first 30,000';
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Dashboard Overview</h2>
          <p className="mt-1 text-sm text-slate-500">
            Welcome! This is your company data analysis workspace.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {folders?.countedAt && (
            <span className="text-xs text-slate-400">Counted at {formatTime(folders.countedAt)}</span>
          )}
          <button
            onClick={() => load(true)}
            disabled={loading || status !== 'connected'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshIcon width={16} height={16} className={loading ? 'animate-spin' : ''} /> Recount
          </button>
        </div>
      </div>

      <BackendStatusCard />

      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Total Files Analysed"
          value={show(formatNumber(summary?.totalFilesAnalysed))}
          hint={analysis?.queued
            ? `${formatNumber(analysis.queued)} waiting · AI analysis comes in Phase 8`
            : 'Excel, Sheets, PDF & Word'}
          icon={FileIcon}
        />
        <StatCard
          label="Total Folders Connected"
          value={show(driveConnected ? formatNumber(summary?.totalFoldersConnected) : '—')}
          hint={folderHint}
          icon={FolderIcon}
          accent="bg-amber-50 text-amber-600"
        />
        <Link to="/files" className="block transition-transform hover:-translate-y-0.5">
          <StatCard
            label="Files in Analysis List"
            value={show(formatNumber(analysis?.total))}
            hint={analysis?.total
              ? `${analysis.spreadsheets} sheets · ${analysis.documentsAndPdf} docs/PDF · ${formatBytes(analysis.totalSize)}`
              : 'Pick files on the Google Drive page'}
            icon={SparkIcon}
            accent="bg-purple-50 text-purple-600"
          />
        </Link>
        <StatCard
          label="API Status"
          value={status === 'connected' ? 'Online' : status === 'checking' ? '…' : 'Offline'}
          hint="localhost:5000"
          icon={ServerIcon}
          accent="bg-emerald-50 text-emerald-600"
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <SalesChart data={summary?.salesOverview} />
        </div>
        <DriveConnectionCard connected={summary?.googleDriveConnected} />
      </div>

      <RecentActivity items={summary?.recentActivity} />
    </div>
  );
}
