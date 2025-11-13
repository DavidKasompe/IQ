export default function TelemetryPreview() {
  return (
    <section id="learn" className="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 px-4 py-24 sm:px-10 shadow-[0_30px_60px_-40px_rgba(15,23,42,0.35)]">
      <div className="pointer-events-none absolute -left-32 bottom-10 h-[26rem] w-[26rem] rounded-full bg-blue-200/35 blur-3xl" />
      <div className="pointer-events-none absolute right-0 top-8 h-[22rem] w-[22rem] rounded-full bg-blue-300/25 blur-3xl" />
      <div className="relative mx-auto flex max-w-5xl flex-col items-center">
        <div className="w-full rounded-[28px] border border-slate-200 bg-slate-50 p-6 shadow-[0_40px_120px_-60px_rgba(15,23,42,0.25)]">
          <div className="rounded-3xl border border-slate-200 bg-white px-10 py-32 text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 text-3xl text-white shadow-lg shadow-blue-500/30">
              ⚡
            </div>
            <p className="mt-6 text-sm font-semibold uppercase tracking-[0.35em] text-blue-700">Live Telemetry Visualization</p>
          </div>
        </div>
      </div>
    </section>
  );
}
