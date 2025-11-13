import { useMemo } from 'react';
import { useTrack } from '../../context/TrackContext.jsx';

const FALLBACK_STATS = [
  { label: 'Tire Wear', value: '78%' },
  { label: 'Sector Delta', value: '-0.12s' },
  { label: 'Lap Distance', value: '4.08 km' }
];

export default function MapView() {
  const { track } = useTrack();

  const stats = useMemo(() => {
    if (!track) {
      return FALLBACK_STATS;
    }
    return FALLBACK_STATS;
  }, [track]);

  return (
    <div className="rounded-3xl border border-white/5 bg-black/40 p-6 shadow-glow">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-[0.4em] text-text-subtle">Track Visualization</h3>
        <span className="text-xs text-text-subtle">{track?.name ?? 'AI Overlay'}</span>
      </div>
      <div className="mt-6 flex flex-col items-center gap-4">
        {track?.map ? (
          <div className="flex w-full max-w-md flex-col items-center gap-3">
            <div className="w-full overflow-hidden rounded-3xl border border-white/10 bg-black/20">
              <img
                src={track.map}
                alt={`${track.name} map`}
                className="h-64 w-full object-contain"
              />
            </div>
            <p className="text-xs text-text-subtle">
              Live overlays will render on top of the {track.name} circuit map once telemetry sectors are synced.
            </p>
          </div>
        ) : (
          <div className="flex w-full max-w-xs flex-col items-center gap-4">
            <div className="relative h-48 w-full overflow-hidden rounded-full border border-white/10 bg-gradient-to-br from-white/10 via-transparent to-transparent">
              <svg viewBox="0 0 200 200" className="h-full w-full text-white/50">
                <path
                  d="M160 95c4 38-26 62-63 65-43 3-59-14-74-45-9-21 3-49 22-61 24-15 71-23 91-6 15 13 21 29 24 47z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <circle cx="70" cy="90" r="5" fill="#fff" />
                <circle cx="130" cy="120" r="5" fill="#00c2ff" />
              </svg>
            </div>
            <p className="text-xs text-text-subtle text-center">
              Map asset not yet uploaded for {track?.name ?? 'this track'}. Upload a PNG/SVG to `public/maps` and update
              the track config to enable rich overlays.
            </p>
          </div>
        )}
        <div className="grid w-full gap-3 sm:grid-cols-3">
          {stats.map((item) => (
            <div key={item.label} className="rounded-xl border border-white/5 bg-black/30 px-4 py-3 text-center">
              <p className="text-xs uppercase tracking-[0.3em] text-text-subtle">{item.label}</p>
              <p className="mt-2 text-lg font-semibold text-white">{item.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
