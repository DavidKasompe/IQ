const features = [
  {
    title: 'Real-Time Telemetry',
    description: 'Monitor speed, RPM, braking, and acceleration with live telemetry data visualization.',
    icon: {
      type: 'image',
      src: '/icons/chart.png',
      alt: 'Chart icon representing telemetry data'
    }
  },
  {
    title: 'Track Map View',
    description: 'Visualize racing lines, apex points, and driver performance across the track layout.',
    icon: '🗺️',
  },
  {
    title: 'Performance Insights',
    description: 'Analyze trends, compare lap times, and identify optimization opportunities instantly.',
    icon: '🔍',
  },
  {
    title: 'Lap Analysis',
    description: 'Deep dive into each lap with detailed speed and braking curves for every section.',
    icon: '⚡',
  },
];

export default function FeatureHighlights() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-b from-white via-blue-50 to-blue-100/40 px-6 py-20 text-slate-900 shadow-glow">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-blue-200/30 via-transparent to-transparent blur-3xl" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-blue-100/40 via-transparent to-transparent blur-3xl" />
      <div className="relative mx-auto max-w-5xl text-center">
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
          Powerful Features for{' '}
          <span className="bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-500 bg-clip-text text-transparent">
            Winning Performance
          </span>
        </h2>
        <p className="mt-4 text-base text-slate-600">
          Everything you need to analyze, understand, and improve your racing performance.
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-200 bg-slate-100 p-6 text-left shadow-[0_25px_60px_-40px_rgba(100,116,139,0.35)] transition hover:border-blue-300 hover:shadow-[0_25px_80px_-40px_rgba(59,130,246,0.35)]"
            >
              <div className="flex items-start gap-4">
                {feature.icon?.type === 'image' ? (
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 p-2">
                    <img
                      src={feature.icon.src}
                      alt={feature.icon.alt}
                      className="h-full w-full object-contain"
                      loading="lazy"
                    />
                  </span>
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 text-2xl text-white">
                    {feature.icon}
                  </span>
                )}
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-slate-900">{feature.title}</h3>
                  <p className="text-sm text-slate-600">{feature.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
