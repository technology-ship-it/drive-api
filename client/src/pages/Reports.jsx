// Reports: a picture of the connected Google Drive, built from one scan.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LabelList,
} from 'recharts';
import Card from '../components/Card.jsx';
import StatCard from '../components/StatCard.jsx';
import FileTypeIcon from '../components/FileTypeIcon.jsx';
import {
  FileIcon, FolderIcon, CloudIcon, UsersIcon, ClockIcon, RefreshIcon, ExternalIcon, DriveIcon, ReportIcon,
} from '../components/Icons.jsx';
import { getDriveReport } from '../services/reportService.js';
import { formatBytes, formatNumber, formatShortDate, formatDateTime } from '../utils/format.js';
import { friendlyType } from '../utils/fileTypes.js';

// Chart tokens (one series -> one hue; text stays in text colours).
const SERIES = '#257de0';
const GRID = '#eef0f3';
const AXIS_TEXT = '#666666';

export default function Reports() {
  const [data, setData] = useState(null); // { connected, account, report }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (fresh = false) => {
    setLoading(true);
    setError('');
    try {
      setData(await getDriveReport({ fresh }));
    } catch (err) {
      setError(err.status === 404
        ? 'The backend is running an older version without Reports. Restart it (Ctrl+C, then "npm run dev" in the server folder).'
        : err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const report = data?.report;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Reports</h2>
          <p className="mt-1 text-sm text-slate-500">
            {report
              ? <>Google Drive report for {data.account?.emailAddress} · generated {formatDateTime(report.generatedAt)}{report.cached && ' (cached)'}</>
              : 'An overview of your connected Google Drive.'}
          </p>
        </div>
        {report && (
          <div className="flex items-center gap-2 print:hidden">
            <button
              onClick={() => downloadCsv(report, data.account?.emailAddress)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Download CSV
            </button>
            <button
              onClick={() => window.print()}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Print / PDF
            </button>
            <button
              onClick={() => load(true)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <RefreshIcon width={16} height={16} className={loading ? 'animate-spin' : ''} /> Regenerate
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start justify-between gap-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <p>❌ {error}</p>
          <button onClick={() => load()} className="shrink-0 font-medium underline hover:no-underline">Try again</button>
        </div>
      )}

      {loading && !report && <LoadingState />}

      {!loading && data && !data.connected && (
        <Card>
          <div className="py-12 text-center">
            <span className="inline-flex rounded-full bg-amber-50 p-4 text-amber-600"><DriveIcon width={28} height={28} /></span>
            <p className="mt-4 text-sm font-medium text-slate-900">Google Drive is not connected</p>
            <p className="mt-1 text-sm text-slate-500">Connect Google Drive to generate your report.</p>
            <Link to="/drive" className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:underline">
              Go to Google Drive →
            </Link>
          </div>
        </Card>
      )}

      {report && <ReportBody report={report} />}
    </div>
  );
}

function ReportBody({ report }) {
  const t = report.totals;
  const quota = report.storageQuota;
  const used = quota?.usage ? Number(quota.usage) : null;
  const limit = quota?.limit ? Number(quota.limit) : null;

  return (
    <>
      {report.capped && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          ⚠️ Your Drive is very large, so this report covers the first 25,000 items only.
        </p>
      )}

      <div className="grid grid-cols-3 gap-4">
        <StatCard
          label="Files"
          value={formatNumber(t.files)}
          hint={`${formatNumber(t.ownedByMe)} owned by you · ${formatNumber(t.sharedWithMe)} shared with you`}
          icon={FileIcon}
        />
        <StatCard
          label="Folders"
          value={formatNumber(t.folders)}
          hint={t.systemItems ? `${formatNumber(t.systemItems)} system items (.git, .bin…) not counted` : 'In your Google Drive'}
          icon={FolderIcon}
          accent="bg-amber-50 text-amber-600"
        />
        <StatCard
          label="Storage used"
          value={used != null ? formatBytes(used) : '—'}
          hint={limit ? `of ${formatBytes(limit)} (${((used / limit) * 100).toFixed(1)}%)` : 'Google account storage'}
          icon={CloudIcon}
          accent="bg-sky-50 text-sky-600"
        />
        <StatCard
          label="Shared by you"
          value={formatNumber(t.sharedByMe)}
          hint="Your files that other people can open"
          icon={UsersIcon}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Old files"
          value={formatNumber(t.staleFiles)}
          hint={`Not changed in over a year · ${formatBytes(t.staleSize)}`}
          icon={ClockIcon}
          accent="bg-slate-100 text-slate-600"
        />
        <StatCard
          label="Duplicate copies"
          value={formatNumber(t.duplicateFiles)}
          hint={!t.duplicateFiles ? 'No duplicates found'
            : t.duplicateWasted ? `${formatBytes(t.duplicateWasted)} could be freed`
              : 'Google Docs/Sheets copies use no storage'}
          icon={ReportIcon}
          accent="bg-orange-50 text-orange-600"
        />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <FileTypesChart data={report.byKind} />
        <ActivityChart data={report.activity} />
      </div>

      <AnalysisSummary analysis={report.analysis} />

      <div className="grid grid-cols-2 gap-6">
        <FileTable title="Largest files" files={report.largest} empty="No files with a size yet." />
        <FileTable
          title="Old files (not changed in over a year)"
          files={report.stale}
          showModified
          empty="Nothing older than a year. 🎉"
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2"><DuplicatesTable groups={report.duplicates} /></div>
        <TopSharers sharers={report.topSharers} total={t.sharedWithMe} />
      </div>
    </>
  );
}

// ---------- Charts ----------

// "Chart / Table" switch shown on each chart card.
function ViewSwitch({ value, onChange, options = [['chart', 'Chart'], ['table', 'Table']] }) {
  return (
    <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs print:hidden">
      {options.map(([id, label]) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={`rounded-md px-2.5 py-1 font-medium ${value === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function ChartTooltip({ active, payload, label, format }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-slate-900">{payload[0].payload.label ?? label}</p>
      <p className="text-slate-600">{format(payload[0].value, payload[0].payload)}</p>
    </div>
  );
}

// Ranked horizontal bars, largest first, one hue.
function FileTypesChart({ data }) {
  const [measure, setMeasure] = useState('count');
  const [view, setView] = useState('chart');
  const rows = [...data].sort((a, b) => b[measure] - a[measure]);
  const fmt = measure === 'count' ? (v) => `${formatNumber(v)} files` : (v) => formatBytes(v);
  const hasData = rows.some((r) => r[measure] > 0);

  return (
    <Card
      title="Files by type"
      action={(
        <div className="flex items-center gap-2">
          <ViewSwitch value={measure} onChange={setMeasure} options={[['count', 'Count'], ['size', 'Size']]} />
          <ViewSwitch value={view} onChange={setView} />
        </div>
      )}
    >
      {view === 'table' ? (
        <SimpleTable
          headers={['Type', 'Files', 'Size']}
          rows={rows.map((r) => [r.label, formatNumber(r.count), formatBytes(r.size)])}
        />
      ) : !hasData ? (
        <p className="py-16 text-center text-sm text-slate-500">
          {measure === 'size' ? 'Google Docs, Sheets and Slides use no storage, so there is no size to show.' : 'No files found.'}
        </p>
      ) : (
        <div style={{ height: Math.max(160, rows.length * 38) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 72, left: 8, bottom: 0 }} barCategoryGap={8}>
              <XAxis type="number" hide domain={[0, 'dataMax']} />
              <YAxis
                type="category"
                dataKey="label"
                width={110}
                tickLine={false}
                axisLine={false}
                tick={{ fill: AXIS_TEXT, fontSize: 12 }}
              />
              <Tooltip content={<ChartTooltip format={fmt} />} cursor={{ fill: 'rgba(15,23,42,0.04)' }} />
              <Bar dataKey={measure} fill={SERIES} radius={[0, 4, 4, 0]} maxBarSize={20} isAnimationActive={false}>
                <LabelList dataKey={measure} position="right" formatter={measure === 'count' ? formatNumber : formatBytes} fill="#334155" fontSize={12} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

// Files changed per month, last 12 months.
function ActivityChart({ data }) {
  const [view, setView] = useState('chart');
  const total = data.reduce((n, d) => n + d.files, 0);
  const peak = data.reduce((best, d) => (d.files > best.files ? d : best), data[0]);

  return (
    <Card title="Files changed per month" action={<ViewSwitch value={view} onChange={setView} />}>
      <p className="-mt-2 mb-3 text-xs text-slate-500">
        {formatNumber(total)} files changed in the last 12 months
        {peak?.files > 0 && <> · busiest month: <span className="font-medium text-slate-700">{peak.label}</span> ({formatNumber(peak.files)})</>}
      </p>
      {view === 'table' ? (
        <SimpleTable headers={['Month', 'Files changed']} rows={data.map((d) => [d.label, formatNumber(d.files)])} />
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: AXIS_TEXT, fontSize: 11 }} interval={0} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: AXIS_TEXT, fontSize: 12 }} allowDecimals={false} />
              <Tooltip content={<ChartTooltip format={(v) => `${formatNumber(v)} files changed`} />} cursor={{ fill: 'rgba(15,23,42,0.04)' }} />
              <Bar dataKey="files" fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

// ---------- Tables & lists ----------

function SimpleTable({ headers, rows }) {
  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b border-slate-200 text-xs text-slate-500">
        <tr>{headers.map((h, i) => <th key={h} className={`py-2 font-medium ${i ? 'text-right' : ''}`}>{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((r) => (
          <tr key={r[0]}>{r.map((c, i) => <td key={i} className={`py-2 ${i ? 'text-right tabular-nums text-slate-600' : 'text-slate-900'}`}>{c}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

function OpenLink({ href }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex shrink-0 rounded p-0.5 text-slate-400 hover:text-indigo-600 print:hidden" title="Open in Google Drive">
      <ExternalIcon width={14} height={14} />
    </a>
  );
}

function FileTable({ title, files, showModified = false, empty }) {
  return (
    <Card title={title}>
      {files.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">{empty}</p>
      ) : (
        <table className="w-full table-fixed text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="py-2 font-medium">Name</th>
              <th className="w-24 py-2 font-medium">{showModified ? 'Last changed' : 'Owner'}</th>
              <th className="w-20 py-2 text-right font-medium">Size</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {files.map((f) => (
              <tr key={f.id}>
                <td className="py-2">
                  <span className="flex items-center gap-2">
                    <FileTypeIcon mimeType={f.mimeType} size={16} />
                    <span className="truncate text-slate-900" title={`${f.name} · ${friendlyType(f.mimeType)}`}>{f.name}</span>
                    <OpenLink href={f.webViewLink} />
                  </span>
                </td>
                <td className="truncate py-2 text-slate-600">{showModified ? formatShortDate(f.modifiedTime) : f.owner}</td>
                <td className="py-2 text-right tabular-nums text-slate-600">{formatBytes(f.size)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function DuplicatesTable({ groups }) {
  const [openKey, setOpenKey] = useState(null);
  return (
    <Card title="Possible duplicates" action={<span className="text-xs text-slate-500">Same name, size and type · “—” = Google file, uses no storage</span>}>
      {groups.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">No duplicate files found. 🎉</p>
      ) : (
        <table className="w-full table-fixed text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="py-2 font-medium">File</th>
              <th className="w-20 py-2 text-right font-medium">Copies</th>
              <th className="w-24 py-2 text-right font-medium">Size each</th>
              <th className="w-28 py-2 text-right font-medium">Could free</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {groups.map((g) => {
              const key = `${g.name}|${g.size}|${g.mimeType}`;
              const open = openKey === key;
              return (
                <tr key={key} className="align-top">
                  <td className="py-2">
                    <button onClick={() => setOpenKey(open ? null : key)} className="flex max-w-full items-center gap-2 text-left text-slate-900 hover:text-indigo-600">
                      <FileTypeIcon mimeType={g.mimeType} size={16} />
                      <span className="truncate">{g.name}</span>
                      <span className="shrink-0 text-xs text-slate-400 print:hidden">{open ? 'hide' : 'show'}</span>
                    </button>
                    {open && (
                      <ul className="mt-1.5 space-y-1 pl-6 text-xs text-slate-600">
                        {g.files.map((f) => (
                          <li key={f.id} className="flex items-center gap-1">
                            <span>Owner {f.owner} · changed {formatShortDate(f.modifiedTime)}</span>
                            <OpenLink href={f.webViewLink} />
                          </li>
                        ))}
                        {g.copies > g.files.length && <li>…and {g.copies - g.files.length} more</li>}
                      </ul>
                    )}
                  </td>
                  <td className="py-2 text-right tabular-nums text-slate-600">{g.copies}</td>
                  <td className="py-2 text-right tabular-nums text-slate-600">{g.size ? formatBytes(g.size) : '—'}</td>
                  <td className="py-2 text-right tabular-nums font-medium text-slate-900">{g.wasted ? formatBytes(g.wasted) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Card>
  );
}

// Meter list: who shares the most files with you.
function TopSharers({ sharers, total }) {
  const max = sharers[0]?.count || 1;
  return (
    <Card title="Top people sharing with you">
      {sharers.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">Nobody has shared files with you yet.</p>
      ) : (
        <ul className="space-y-3">
          {sharers.map((s) => (
            <li key={s.name}>
              <div className="flex justify-between text-sm">
                <span className="truncate text-slate-900">{s.name}</span>
                <span className="tabular-nums text-slate-600">{formatNumber(s.count)}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                <div className="h-full rounded-full" style={{ width: `${(s.count / max) * 100}%`, background: SERIES }} />
              </div>
            </li>
          ))}
          <li className="pt-1 text-xs text-slate-500">{formatNumber(total)} files shared with you in total</li>
        </ul>
      )}
    </Card>
  );
}

function AnalysisSummary({ analysis }) {
  if (!analysis) return null;
  const items = [
    ['In analysis list', formatNumber(analysis.total)],
    ['Analysed', formatNumber(analysis.analysed)],
    ['Spreadsheets', formatNumber(analysis.spreadsheets)],
    ['Documents & PDF', formatNumber(analysis.documentsAndPdf)],
    ['Total size', formatBytes(analysis.totalSize)],
  ];
  return (
    <Card title="Analysis list" action={<Link to="/files" className="text-xs font-medium text-indigo-600 hover:underline print:hidden">Open Files →</Link>}>
      <dl className="grid grid-cols-5 divide-x divide-slate-100">
        {items.map(([label, value]) => (
          <div key={label} className="px-4 first:pl-0">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function LoadingState() {
  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-500">Scanning your Google Drive… large Drives can take up to a minute.</p>
      <div className="grid grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div className="h-72 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-72 animate-pulse rounded-xl bg-slate-100" />
      </div>
    </div>
  );
}

// ---------- CSV export ----------

function downloadCsv(report, email) {
  const esc = (v) => {
    const s = String(v ?? '');
    // Quote, and neutralise cells Excel would run as formulas.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const lines = [];
  const row = (...cells) => lines.push(cells.map(esc).join(','));
  const t = report.totals;

  row('Google Drive report', email, report.generatedAt);
  row();
  row('Summary');
  row('Files', t.files); row('Folders', t.folders); row('Owned by me', t.ownedByMe);
  row('Shared with me', t.sharedWithMe); row('Shared by me', t.sharedByMe);
  row('Old files (1y+)', t.staleFiles); row('Duplicate copies', t.duplicateFiles);
  row('Duplicate bytes', t.duplicateWasted); row('Total file bytes', t.totalSize);
  row();
  row('Files by type'); row('Type', 'Files', 'Bytes');
  report.byKind.forEach((k) => row(k.label, k.count, k.size));
  row();
  row('Files changed per month'); row('Month', 'Files');
  report.activity.forEach((a) => row(a.month, a.files));
  row();
  row('Largest files'); row('Name', 'Type', 'Owner', 'Bytes', 'Modified', 'Link');
  report.largest.forEach((f) => row(f.name, friendlyType(f.mimeType), f.owner, f.size, f.modifiedTime, f.webViewLink));
  row();
  row('Old files'); row('Name', 'Type', 'Owner', 'Bytes', 'Modified', 'Link');
  report.stale.forEach((f) => row(f.name, friendlyType(f.mimeType), f.owner, f.size, f.modifiedTime, f.webViewLink));
  row();
  row('Possible duplicates'); row('Name', 'Copies', 'Bytes each', 'Bytes could free');
  report.duplicates.forEach((d) => row(d.name, d.copies, d.size, d.wasted));

  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `drive-report-${report.generatedAt.slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
