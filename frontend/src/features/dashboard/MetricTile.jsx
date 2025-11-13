export default function MetricTile({ title, value, subtitle, trend }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-black/40 p-6 shadow-glow transition hover:border-white/10">
      <p className="text-xs uppercase tracking-[0.4em] text-text-subtle">{title}</p>
      <div className="mt-3 flex items-end gap-2">
        <span className="text-3xl font-semibold text-white">{value}</span>
        {trend ? <span className="text-xs text-text-subtle">{trend}</span> : null}
      </div>
      {subtitle ? <p className="mt-2 text-sm text-text-subtle">{subtitle}</p> : null}
    </div>
  );
}
