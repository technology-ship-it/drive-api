import Card from './Card.jsx';
import { ClockIcon } from './Icons.jsx';
import { formatDateTime } from '../utils/format.js';

export default function RecentActivity({ items = [] }) {
  return (
    <Card title="Recent Activity">
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No activity yet.</p>
      ) : (
        <ul className="space-y-4">
          {items.map((item) => (
            <li key={item.id} className="flex gap-3">
              <span className="mt-0.5 rounded-full bg-slate-100 p-1.5 text-slate-500">
                <ClockIcon width={14} height={14} />
              </span>
              <div>
                <p className="text-sm text-slate-900">{item.message}</p>
                <p className="text-xs text-slate-500">{formatDateTime(item.time)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
