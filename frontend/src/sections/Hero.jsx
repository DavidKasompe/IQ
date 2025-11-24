import HeroCta from '../features/landing/HeroCta.jsx';

export default function Hero() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 px-8 py-20 text-slate-900 shadow-[0_30px_60px_-40px_rgba(15,23,42,0.35)] dark:bg-black dark:border-zinc-800 dark:text-white dark:shadow-none transition-all">
      <div className="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-blue-200/40 blur-3xl dark:bg-blue-500/10" />
      <div className="pointer-events-none absolute -right-16 top-1/3 h-96 w-96 rounded-full bg-indigo-200/35 blur-3xl dark:bg-indigo-500/10" />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-100/70 px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-blue-700 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-400">
          <span className="text-blue-500 dark:text-blue-400">⚙</span> Advanced Racing Analytics
        </span>
        <h1 className="mt-8 text-4xl font-semibold leading-tight text-slate-900 md:text-5xl dark:text-white">
          Drive Faster with
          <span className="block bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-500 bg-clip-text text-transparent">
            Intelligent Data
          </span>
        </h1>
        <p className="mt-6 max-w-2xl text-base text-slate-600 md:text-lg dark:text-zinc-400">
          RaceIQ transforms raw telemetry into actionable insights. Analyze every aspect of your racing performance with
          real-time data visualization and advanced analytics.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <HeroCta primaryLabel="Explore Dashboard" secondaryLabel="Learn More" />
        </div>
      </div>
    </section>
  );
}
