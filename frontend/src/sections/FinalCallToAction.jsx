import HeroCta from '../features/landing/HeroCta.jsx';

export default function FinalCallToAction() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-b from-white via-blue-50 to-blue-100/40 px-6 py-20 text-slate-900 shadow-glow dark:from-black dark:via-black dark:to-zinc-900 dark:border-zinc-800 dark:text-white dark:shadow-none transition-all">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-blue-200/30 via-transparent to-transparent blur-3xl dark:from-blue-500/10" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-blue-100/30 via-transparent to-transparent blur-3xl dark:from-blue-500/10" />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl text-slate-900 dark:text-white">
          Ready to
          <span className="ml-2 bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-500 bg-clip-text text-transparent">
            Dominate the Track?
          </span>
        </h2>
        <p className="mt-4 text-base text-slate-600 dark:text-zinc-400">
          Join thousands of drivers already using RaceIQ to improve their performance and achieve their racing goals.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <HeroCta
            primaryLabel="Start Analysis"
            primaryHref="/insights"
            secondaryLabel="Request Demo"
            secondaryHref="#contact"
          />
        </div>
      </div>
    </section>
  );
}
