import Dashboard from '../features/dashboard/Dashboard.jsx';

export default function DriverInsights() {
  return (
    <div className="space-y-12">
      <section className="space-y-3">
        <h1 className="text-3xl font-semibold text-white">Driver Insights</h1>
        <p className="max-w-3xl text-sm text-text-subtle">
          Monitor live telemetry, compare lap performance, and anticipate strategy shifts using RaceIQ&apos;s
          intelligent analytics suite. This page will connect to the FastAPI backend and WebSocket telemetry stream.
        </p>
      </section>

      <Dashboard />
    </div>
  );
}
