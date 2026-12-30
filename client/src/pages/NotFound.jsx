import { Link } from 'react-router-dom';
import Card from '../components/Card.jsx';

export default function NotFound() {
  return (
    <Card>
      <h2 className="text-xl font-semibold text-slate-900">Page not found</h2>
      <Link to="/" className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:underline">
        ← Back to Dashboard
      </Link>
    </Card>
  );
}
