export default function TelemetryMetrics({ snapshot }) {
  const metrics = [
    { label: 'Speed', value: `${snapshot.speed} km/h`, help: 'Instantaneous velocity' },
    { label: 'RPM', value: snapshot.rpm.toLocaleString(), help: 'Engine revolutions per minute' },
    { label: 'Gear', value: snapshot.gear, help: 'Current gear selection' },
    { label: 'Throttle', value: `${snapshot.throttle}%`, help: 'Average throttle application' },
    { label: 'Brake', value: `${snapshot.brake}%`, help: 'Brake pressure usage' },
    { label: 'Tire Wear', value: `${snapshot.tireWear}%`, help: 'Estimated remaining tire life' }
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {metrics.map((metric) => (
        <div key={metric.label} className="rounded-2xl border border-white/5 bg-black/30 p-4 shadow-glow">
          <p className="text-xs uppercase tracking-[0.3em] text-text-subtle">{metric.label}</p>
          <p className="mt-2 text-2xl font-semibold text-white">{metric.value}</p>
          <p className="mt-3 text-xs text-text-subtle">{metric.help}</p>
        </div>
      ))}
    </div>
  );
}
