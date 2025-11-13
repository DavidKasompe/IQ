export default function HeroCta({
  primaryLabel = 'Explore Dashboard',
  primaryHref = '#dashboard',
  secondaryLabel = 'Learn More',
  secondaryHref = '#learn'
} = {}) {
  return (
    <div className="flex flex-wrap gap-4">
      <a
        href={primaryHref}
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:shadow-blue-500/40"
      >
        {primaryLabel}
        <span aria-hidden="true">→</span>
      </a>
      <a
        href={secondaryHref}
        className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-6 py-3 text-sm font-semibold text-blue-600 transition hover:bg-blue-50"
      >
        {secondaryLabel}
      </a>
    </div>
  );
}
