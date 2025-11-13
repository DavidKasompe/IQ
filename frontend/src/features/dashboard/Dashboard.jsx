import { useMemo } from 'react';
import MetricTile from './MetricTile.jsx';
import LapGraph from './LapGraph.jsx';
import MapView from '../track/MapView.jsx';
import TelemetryMetrics from './TelemetryMetrics.jsx';
import { useRaceData } from '../../hooks/useRaceData.js';

export default function Dashboard() {
  const { telemetry, laps, drivers, status, error, lastUpdated, socketStatus } = useRaceData();
  const currentLap = laps[laps.length - 1];
  const bestLap = useMemo(
    () => (laps.length ? laps.reduce((best, lap) => (lap.time < best.time ? lap : best), laps[0]) : null),
    [laps]
  );

  const lapChartData = useMemo(
    () => ({
      labels: laps.map((lap) => `Lap ${lap.lap}`),
      datasets: [
        {
          label: 'Lap Time (s)',
          data: laps.map((lap) => lap.time),
          borderColor: '#00c2ff',
          backgroundColor: 'rgba(0, 194, 255, 0.15)',
          tension: 0.35,
          fill: true,
          pointRadius: 0
        }
      ]
    }),
    [laps]
  );

  const isLoading = status === 'loading';
  const hasError = status === 'error';

  return (
    <section id="dashboard" className="space-y-8">
      <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.3em] text-text-subtle">
        <span className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${socketStatus === 'connected' ? 'bg-white' : 'bg-white/40 animate-pulse'}`} />
          Telemetry {socketStatus}
        </span>
        {lastUpdated ? <span>Last updated {new Date(lastUpdated).toLocaleTimeString()}</span> : null}
        {isLoading ? <span className="rounded-full bg-white/10 px-3 py-1 text-white">Syncing</span> : null}
      </div>

      {hasError ? (
        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
          <p className="font-semibold uppercase tracking-[0.3em]">Telemetry Error</p>
          <p className="mt-2 text-xs text-red-100">
            {error?.message ?? 'Unable to fetch telemetry data. Displaying last known values.'}
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-3">
        <MetricTile
          title="Current Lap"
          value={currentLap ? `${currentLap.time.toFixed(3)}s` : '—'}
          trend={
            currentLap
              ? `${currentLap.sectorDelta >= 0 ? '+' : ''}${currentLap.sectorDelta.toFixed(2)}s`
              : undefined
          }
          subtitle={currentLap ? `Lap ${currentLap.lap} — AI corrected` : 'Awaiting driver laps'}
        />
        <MetricTile
          title="Best Lap"
          value={bestLap ? `${bestLap.time.toFixed(3)}s` : '—'}
          subtitle={bestLap ? `Lap ${bestLap.lap} — Driver Personal Best` : 'No lap history yet'}
        />
        <MetricTile
          title="Pit Window"
          value={`${telemetry.pitWindow?.toFixed?.(1) ?? telemetry.pitWindow ?? '—'} ${
            telemetry.pitWindow ? 'laps' : ''
          }`}
          subtitle="Projected stint remaining"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr,1fr]">
        <div className="rounded-3xl border border-white/5 bg-black/40 p-6 shadow-glow">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-[0.4em] text-text-subtle">Telemetry Overview</h3>
            <span className="text-xs text-text-subtle">Live Feed</span>
          </div>
          <div className="mt-6">
            <TelemetryMetrics snapshot={telemetry} />
          </div>
          <div className="mt-8 h-64">
            <LapGraph data={lapChartData} />
          </div>
        </div>

        <div className="space-y-6">
          <MapView />
          <div className="rounded-3xl border border-white/5 bg-black/40 p-6 shadow-glow">
            <h3 className="text-sm font-semibold uppercase tracking-[0.4em] text-text-subtle">Driver Comparison</h3>
            <ul className="mt-4 space-y-4 text-sm text-text-subtle">
              {drivers.map((driver, index) => (
                <li
                  key={driver.name}
                  className={`flex items-center justify-between ${index < drivers.length - 1 ? 'border-b border-white/5 pb-4' : ''}`}
                >
                  <div>
                    <p className="text-white">{driver.name}</p>
                    <p className="text-xs uppercase tracking-[0.3em]">{driver.role}</p>
                  </div>
                  <div className="text-right">
                    <p>{driver.bestLap ? `${driver.bestLap.toFixed(3)}s` : '—'}</p>
                    <p className="text-xs uppercase tracking-[0.3em]">{driver.avgSpeed ? `${driver.avgSpeed} km/h` : '—'}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
