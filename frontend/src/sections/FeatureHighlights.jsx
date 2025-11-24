import TelemetryIcon from '../../second/bar-chart-diagram-svgrepo-com.svg';
import MapIcon from '../../second/map-svgrepo-com.svg';
import PerformanceIcon from '../../second/performance-dashboard-svgrepo-com.svg';
import AnalysisIcon from '../../second/page-analysis-svgrepo-com.svg';

const features = [
  {
    title: 'Real-Time Telemetry',
    description: 'Monitor speed, RPM, braking, and acceleration with live telemetry data visualization.',
    icon: TelemetryIcon,
    alt: 'Real-time telemetry icon'
  },
  {
    title: 'Track Map View',
    description: 'Visualize racing lines, apex points, and driver performance across the track layout.',
    icon: MapIcon,
    alt: 'Track map icon'
  },
  {
    title: 'Performance Insights',
    description: 'Analyze trends, compare lap times, and identify optimization opportunities instantly.',
    icon: PerformanceIcon,
    alt: 'Performance dashboard icon'
  },
  {
    title: 'Lap Analysis',
    description: 'Deep dive into each lap with detailed speed and braking curves for every section.',
    icon: AnalysisIcon,
    alt: 'Analysis page icon'
  },
];

export default function FeatureHighlights() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-b from-white via-blue-50 to-blue-100/40 px-6 py-20 text-slate-900 shadow-glow dark:from-black dark:via-black dark:to-zinc-900 dark:border-zinc-800 dark:text-white dark:shadow-none transition-all">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-blue-200/30 via-transparent to-transparent blur-3xl dark:from-blue-500/10" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-blue-100/40 via-transparent to-transparent blur-3xl dark:from-blue-500/10" />
      <div className="relative mx-auto max-w-5xl text-center">
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl text-slate-900 dark:text-white">
          Powerful Features for{' '}
          <span className="bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-500 bg-clip-text text-transparent">
            Winning Performance
          </span>
        </h2>
        <p className="mt-4 text-base text-slate-600 dark:text-zinc-400">
          Everything you need to analyze, understand, and improve your racing performance.
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-200 bg-slate-100 p-6 text-left shadow-[0_25px_60px_-40px_rgba(100,116,139,0.35)] transition hover:border-blue-300 hover:shadow-[0_25px_80px_-40px_rgba(59,130,246,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none dark:hover:border-blue-500/50 dark:hover:bg-zinc-800/80"
            >
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm dark:bg-zinc-800 dark:shadow-none">
                  <img src={feature.icon} alt={feature.alt} className="h-8 w-8 object-contain" loading="lazy" />
                </span>
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{feature.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-zinc-400">{feature.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
