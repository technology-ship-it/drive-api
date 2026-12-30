import Card from '../components/Card.jsx';

export default function ComingSoon({ title, phase }) {
  return (
    <Card>
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm text-slate-500">This section will be built in {phase}.</p>
    </Card>
  );
}
