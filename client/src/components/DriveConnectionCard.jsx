// Dashboard card: shows whether Google Drive is connected and links to the Drive page.
import { Link } from 'react-router-dom';
import Card from './Card.jsx';
import StatusBadge from './StatusBadge.jsx';
import { DriveIcon } from './Icons.jsx';

export default function DriveConnectionCard({ connected = false }) {
  return (
    <Card title="Google Drive">
      <div className="flex items-start gap-3">
        <span className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
          <DriveIcon />
        </span>
        <div className="flex-1">
          <StatusBadge status={connected ? 'connected' : 'inactive'} />
          <p className="mt-2 text-sm text-slate-500">
            {connected
              ? 'Your Google Drive is connected (read-only).'
              : 'Connect your company Google Drive to start analysing Excel, Sheets, PDF and Word files.'}
          </p>
        </div>
      </div>
      <Link
        to="/drive"
        className="mt-4 block w-full rounded-lg bg-indigo-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-indigo-700"
      >
        {connected ? 'Browse Drive files' : 'Connect Google Drive'}
      </Link>
    </Card>
  );
}
