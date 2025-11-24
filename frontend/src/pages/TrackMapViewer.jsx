import TrackSwitcher from '../features/track/TrackSwitcher.jsx';
import { useTrack } from '../context/TrackContext.jsx';
import { useEffect, useState, useRef, useMemo } from 'react';
import { useParams } from 'react-router-dom';

export default function TrackMapViewer() {
  const { id } = useParams();
  const { trackId, setTrackId, track } = useTrack();
  const [sectors, setSectors] = useState({ 'S1.a': true, 'S1.b': true, 'S2': true, 'S3': true });
  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const dragging = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  const [calibrate, setCalibrate] = useState(false);
  const draggingPoly = useRef(null); // { id, lastX, lastY } in SVG coords

  useEffect(() => {
    if (id && id !== trackId) {
      setTrackId(id);
    }
  }, [id, trackId, setTrackId]);

  function onMouseDown(e) {
    if (calibrate) return; // disable map drag during calibration
    dragging.current = true;
    last.current = { x: e.clientX, y: e.clientY };
  }
  function onMouseMove(e) {
    if (draggingPoly.current) {
      // move polygon in SVG space
      const svg = e.currentTarget.querySelector('svg');
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      const dx = x - draggingPoly.current.lastX;
      const dy = y - draggingPoly.current.lastY;
      draggingPoly.current.lastX = x;
      draggingPoly.current.lastY = y;
      // apply delta to current track polygon
      setShapesByTrack((prev) => {
        const list = (prev[track.id] ?? []).map((sh) => {
          if (sh.id !== draggingPoly.current.id) return sh;
          const newPoints = sh.points
            .split(' ')
            .map((p) => p.split(',').map(Number))
            .map(([px, py]) => [
              Math.max(0, Math.min(100, px + dx)),
              Math.max(0, Math.min(100, py + dy))
            ])
            .map(([px, py]) => `${px.toFixed(2)},${py.toFixed(2)}`)
            .join(' ');
          return { ...sh, points: newPoints };
        });
        return { ...prev, [track.id]: list };
      });
      return;
    }
    if (!dragging.current) return;
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    setTx((v) => v + dx);
    setTy((v) => v + dy);
    last.current = { x: e.clientX, y: e.clientY };
  }
  function endDrag() {
    dragging.current = false;
    draggingPoly.current = null;
  }
  function zoom(delta) {
    setScale((s) => {
      const next = Math.min(3, Math.max(0.5, s + delta));
      return Number(next.toFixed(2));
    });
  }
  function resetView() {
    setScale(1);
    setTx(0);
    setTy(0);
  }

  // Per-track sector polygons in normalized coordinates (0-100 viewBox)
  const sectorShapes = useMemo(() => ({
    barber: [
      { id: 'S1.a', label: 'S1', color: '#3b82f6', points: '54,10 64,10 68,30 56,30' },
      { id: 'S1.b', label: 'S1.b', color: '#10b981', points: '35,32 55,32 58,46 32,46' },
      { id: 'S2', label: 'S2', color: '#f59e0b', points: '60,38 84,38 84,62 56,58' },
      { id: 'S3', label: 'S3', color: '#a21caf', points: '14,58 44,56 44,86 14,86' }
    ],
    cota: [
      { id: 'S1.a', label: 'S1', color: '#3b82f6', points: '18,18 42,18 44,36 22,34' },
      { id: 'S1.b', label: 'S1.b', color: '#10b981', points: '40,34 58,34 60,50 42,50' },
      { id: 'S2', label: 'S2', color: '#f59e0b', points: '58,42 84,40 84,60 58,62' },
      { id: 'S3', label: 'S3', color: '#a21caf', points: '26,58 48,56 50,82 26,82' }
    ],
    road_america: [
      { id: 'S1.a', label: 'S1', color: '#3b82f6', points: '20,22 44,22 46,36 22,36' },
      { id: 'S1.b', label: 'S1.b', color: '#10b981', points: '46,30 60,30 64,46 48,46' },
      { id: 'S2', label: 'S2', color: '#f59e0b', points: '60,40 86,40 86,58 58,58' },
      { id: 'S3', label: 'S3', color: '#a21caf', points: '16,60 44,60 46,84 18,84' }
    ]
    // Add more tracks here as needed
  }), []);

  // Editable shapes per track (initialized from defaults above)
  const [shapesByTrack, setShapesByTrack] = useState(() => sectorShapes);
  useEffect(() => {
    if (track?.id && !shapesByTrack[track.id]) {
      setShapesByTrack((prev) => ({ ...prev, [track.id]: sectorShapes[track.id] ?? [] }));
    }
  }, [track?.id]);
  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">Track Map Viewer</p>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white">Explore Every Circuit</h1>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 dark:bg-zinc-900 dark:border-zinc-700">
          <TrackSwitcher className="text-[11px] tracking-[0.4em] text-blue-500 dark:text-blue-400" />
        </div>
      </header>

      <section className="grid gap-8 lg:grid-cols-[1fr,320px]">
        <div className="rounded-3xl border border-slate-200 bg-slate-100 p-4 shadow-[0_30px_60px_-40px_rgba(15,23,42,0.35)] dark:bg-black dark:border-zinc-800 dark:shadow-none">
          <div
            className="relative flex h-[520px] items-center justify-center overflow-hidden rounded-2xl border border-blue-100 bg-white dark:bg-zinc-900 dark:border-zinc-800"
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={endDrag}
            onMouseLeave={endDrag}
          >
            {track?.map ? (
              <div
                className="relative transform-gpu inline-block"
                style={{ transform: `translate(${tx}px, ${ty}px) scale(${scale})` }}
              >
                <img
                  src={track.map}
                  alt={`${track.name} map`}
                  className="max-h-[520px] w-auto object-contain select-none block dark:invert dark:hue-rotate-180"
                  draggable={false}
                />
                {/* SVG overlay aligned to image box */}
                <svg
                  className="absolute inset-0 h-full w-full pointer-events-none"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="xMidYMid meet"
                >
                  {(shapesByTrack[track.id] ?? []).map((shape) => (
                    sectors[shape.id] && (
                      <g key={shape.id}>
                        <polygon
                          points={shape.points}
                          fill={`${shape.color}40`}
                          stroke={shape.color}
                          strokeWidth={1.2}
                          vectorEffect="non-scaling-stroke"
                          rx={1}
                          ry={1}
                          className={calibrate ? 'pointer-events-auto cursor-move' : ''}
                          onMouseDown={calibrate ? (ev) => {
                            const svg = ev.currentTarget.ownerSVGElement;
                            if (!svg) return;
                            const rect = svg.getBoundingClientRect();
                            const x = ((ev.clientX - rect.left) / rect.width) * 100;
                            const y = ((ev.clientY - rect.top) / rect.height) * 100;
                            draggingPoly.current = { id: shape.id, lastX: x, lastY: y };
                          } : undefined}
                        />
                        <text
                          x={shape.points.split(' ')[0].split(',')[0]}
                          y={shape.points.split(' ')[0].split(',')[1]}
                          fontSize={4}
                          fontWeight={700}
                          fill={shape.color}
                        >
                          {shape.label}
                        </text>
                      </g>
                    )
                  ))}
                </svg>
              </div>
            ) : (
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">No map available</p>
            )}

            {/* Controls */}
            <div className="absolute right-3 top-3 z-10 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => zoom(0.2)}
                className="rounded-md bg-white px-2 py-1 text-sm font-semibold text-slate-700 shadow hover:bg-slate-50 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                aria-label="Zoom in"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => zoom(-0.2)}
                className="rounded-md bg-white px-2 py-1 text-sm font-semibold text-slate-700 shadow hover:bg-slate-50 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                aria-label="Zoom out"
              >
                −
              </button>
              <button
                type="button"
                onClick={resetView}
                className="rounded-md bg-white px-2 py-1 text-sm font-semibold text-slate-700 shadow hover:bg-slate-50 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                aria-label="Reset view"
              >
                reset
              </button>
              <button
                type="button"
                onClick={() => setCalibrate((v) => !v)}
                className={`rounded-md px-2 py-1 text-sm font-semibold shadow ${calibrate ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-50 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700'}`}
                aria-pressed={calibrate}
              >
                {calibrate ? 'Exit calibrate' : 'Calibrate overlays'}
              </button>
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Sector Controls</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
              Toggle sections to highlight performance across the lap.
            </p>
            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-zinc-300">
              {['S1.a', 'S1.b', 'S2', 'S3'].map((sector) => (
                <label key={sector} className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-blue-300 text-blue-500 dark:bg-zinc-800 dark:border-zinc-600"
                    checked={Boolean(sectors[sector])}
                    onChange={(e) =>
                      setSectors((s) => ({ ...s, [sector]: e.target.checked }))
                    }
                  />
                  <span>{sector} — overlay</span>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none">
            <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">Track Metrics</h3>
            <dl className="mt-4 space-y-3 text-sm text-slate-600 dark:text-zinc-300">
              {[
                ['Length', track?.length ?? '—'],
                ['Turns', track?.turns ?? '—'],
                ['Best Lap', track?.bestLap ?? '—'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-zinc-400">{label}</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {calibrate && (
            <div className="rounded-2xl border border-blue-200 bg-white p-4 text-xs text-slate-600 shadow-[0_18px_40px_-24px_rgba(59,130,246,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300">
              <p className="font-semibold text-slate-900 dark:text-white">Overlay coordinates (copy to config)</p>
              <pre className="mt-2 max-h-48 overflow-auto rounded bg-slate-50 p-3 dark:bg-black dark:text-zinc-300">
{JSON.stringify({ [track.id]: shapesByTrack[track.id] ?? [] }, null, 2)}
              </pre>
              <p className="mt-2">Drag polygons on the map to adjust. Exit calibrate to resume panning.</p>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
