import TrackSwitcher from '../features/track/TrackSwitcher.jsx';

export default function TrackMapViewer() {
  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.3em] text-blue-500">Track Map Viewer</p>
          <h1 className="text-3xl font-semibold text-slate-900">Explore Every Circuit</h1>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2">
          <TrackSwitcher className="text-[11px] tracking-[0.4em] text-blue-500" />
        </div>
      </header>

      <section className="grid gap-8 lg:grid-cols-[1fr,320px]">
        <div className="rounded-3xl border border-slate-200 bg-slate-100 p-4 shadow-[0_30px_60px_-40px_rgba(15,23,42,0.35)]">
          <div className="flex h-[520px] items-center justify-center rounded-2xl border border-dashed border-blue-200 bg-white text-blue-600">
            <p className="text-sm font-medium">High-resolution map placeholder</p>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)]">
            <h2 className="text-lg font-semibold text-slate-900">Sector Controls</h2>
            <p className="mt-2 text-sm text-slate-500">
              Toggle sections to highlight performance across the lap.
            </p>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              {['S1.a', 'S1.b', 'S2', 'S3'].map((sector) => (
                <label key={sector} className="flex items-center gap-3">
                  <input type="checkbox" className="h-4 w-4 rounded border-blue-300 text-blue-500" defaultChecked />
                  <span>{sector} — tooltip placeholder</span>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)]">
            <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-500">Track Metrics</h3>
            <dl className="mt-4 space-y-3 text-sm text-slate-600">
              {[
                ['Length', '5.52 km'],
                ['Turns', '20'],
                ['Best Lap', '1:35.240'],
                ['Last Session', 'Today']
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="font-semibold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </section>
    </div>
  );
}
