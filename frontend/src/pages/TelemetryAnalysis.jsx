import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import LiveTrackMap from "../components/LiveTrackMap.jsx";
import TrackSwitcher from "../features/track/TrackSwitcher.jsx";
import AIInsightPanel from "../components/AIInsightPanel.jsx";
import { useRaceData } from "../hooks/useRaceData.js";
import { useTrack } from "../context/TrackContext.jsx";
import LineChart from "../components/charts/LineChart.jsx";

import Select from "../components/ui/Select.jsx";

export default function TelemetryAnalysis() {
  const navigate = useNavigate();
  const { track } = useTrack();
  const {
    telemetry,
    laps,
    drivers,
    summaryTrack,
    status,
    socketStatus,
    lastUpdated,
    history,
  } = useRaceData();

  const [mode, setMode] = useState("live");
  const [showTrail, setShowTrail] = useState(false);
  const [lap, setLap] = useState("");
  const [driver, setDriver] = useState("");
  const [units] = useState(() => localStorage.getItem("units") || "metric");
  const activeTrack = summaryTrack ?? track;

  useEffect(() => {
    if (laps.length && !laps.some((entry) => String(entry.lap) === lap)) {
      setLap(String(laps[0].lap));
    }
  }, [laps, lap]);

  useEffect(() => {
    if (drivers.length && !drivers.some((entry) => entry.name === driver)) {
      setDriver(drivers[0].name);
    }
  }, [drivers, driver]);

  const currentLapData = useMemo(
    () => laps.find((l) => String(l.lap) === lap),
    [laps, lap]
  );

  const labels = useMemo(
    () =>
      history.map((sample) =>
        new Date(sample.timestamp).toLocaleTimeString([], {
          minute: "2-digit",
          second: "2-digit",
        })
      ),
    [history]
  );

  const speedChart = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: units === "imperial" ? "Speed (mph)" : "Speed (km/h)",
          data: history.map((sample) => {
            if (sample.speed == null) return null;
            return units === "imperial"
              ? sample.speed * 0.621371
              : sample.speed;
          }),
          borderColor: "#2563eb",
          backgroundColor: "rgba(37, 99, 235, 0.25)",
          fill: true,
          tension: 0.35,
          pointRadius: 0,
        },
        {
          label: units === "imperial" ? "Distance (ft)" : "Distance (m)",
          data: history.map((sample) => {
            if (sample.distance == null) return null;
            return units === "imperial"
              ? sample.distance * 3.28084
              : sample.distance;
          }),
          borderColor: "#6366f1",
          borderDash: [6, 6],
          yAxisID: "y1",
          pointRadius: 0,
          tension: 0.25,
        },
      ],
    }),
    [history, labels, units]
  );

  const speedOptions = useMemo(
    () => ({
      scales: {
        y: {
          title: {
            display: true,
            text: units === "imperial" ? "Speed (mph)" : "Speed (km/h)",
          },
          beginAtZero: true,
          ticks: { color: "#2563eb" },
        },
        y1: {
          title: {
            display: true,
            text: units === "imperial" ? "Distance (ft)" : "Distance (m)",
          },
          position: "right",
          grid: { drawOnChartArea: false },
          ticks: { color: "#6366f1" },
        },
      },
    }),
    [units]
  );

  const throttleBrakeChart = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: "Throttle (%)",
          data: history.map((sample) => sample.throttle ?? null),
          borderColor: "#22c55e",
          backgroundColor: "rgba(34, 197, 94, 0.15)",
          fill: true,
          tension: 0.3,
          pointRadius: 0,
        },
        {
          label: "Brake Pressure (%)",
          data: history.map((sample) => sample.brake ?? null),
          borderColor: "#ef4444",
          backgroundColor: "rgba(239, 68, 68, 0.15)",
          fill: true,
          tension: 0.3,
          pointRadius: 0,
        },
      ],
    }),
    [history, labels]
  );

  const throttleOptions = useMemo(
    () => ({
      scales: {
        y: {
          suggestedMin: 0,
          suggestedMax: 100,
          ticks: { callback: (value) => `${value}%` },
        },
      },
    }),
    []
  );

  const accelerationChart = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: "AccX (g)",
          data: history.map((sample) => sample.accX ?? null),
          borderColor: "#0ea5e9",
          tension: 0.25,
          pointRadius: 0,
        },
        {
          label: "AccY (g)",
          data: history.map((sample) => sample.accY ?? null),
          borderColor: "#a855f7",
          tension: 0.25,
          pointRadius: 0,
        },
        {
          label: "Steering (°)",
          data: history.map((sample) => sample.steering ?? null),
          borderColor: "#fb923c",
          yAxisID: "y1",
          tension: 0.25,
          pointRadius: 0,
        },
      ],
    }),
    [history, labels]
  );

  const accelerationOptions = useMemo(
    () => ({
      scales: {
        y: {
          title: { display: true, text: "Acceleration (g)" },
          grid: { color: "rgba(148, 163, 184, 0.2)" },
        },
        y1: {
          title: { display: true, text: "Steering Angle (°)" },
          position: "right",
          grid: { drawOnChartArea: false },
          ticks: { color: "#fb923c" },
        },
      },
    }),
    []
  );

  const metrics = useMemo(() => {
    const speedVal = Number.isFinite(telemetry?.speed)
      ? units === "imperial"
        ? telemetry.speed * 0.621371
        : telemetry.speed
      : null;

    return [
      [
        "Speed",
        speedVal != null
          ? `${Math.round(speedVal)} ${units === "imperial" ? "mph" : "km/h"}`
          : "—",
      ],
      ["Gear", Number.isFinite(telemetry?.gear) ? `G${telemetry.gear}` : "—"],
      [
        "Throttle",
        Number.isFinite(telemetry?.throttle)
          ? `${Math.round(telemetry.throttle)}%`
          : "—",
      ],
      [
        "Brake",
        Number.isFinite(telemetry?.brake)
          ? `${Math.round(telemetry.brake)}%`
          : "—",
      ],
      [
        "AccX",
        Number.isFinite(telemetry?.accX)
          ? `${telemetry.accX.toFixed(2)}g`
          : "—",
      ],
      [
        "Steering",
        Number.isFinite(telemetry?.steering)
          ? `${telemetry.steering.toFixed(1)}°`
          : "—",
      ],
    ];
  }, [telemetry, units]);

  const hasHistory = history.length > 0;
  const lastUpdatedLabel = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "—";

  return (
    <div className="grid gap-10 lg:grid-cols-[2fr,1.1fr]">
      <section className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">
              Telemetry Analysis
            </p>
            <h1 className="text-3xl font-semibold text-slate-900 dark:text-white">
              Deep Dive into Race Data
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-zinc-400">
              <span className="rounded-full bg-blue-50 px-3 py-1 font-semibold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                Track: {activeTrack?.name ?? "Unknown"}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold dark:bg-zinc-800 dark:text-zinc-300">
                Status: {status}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold dark:bg-zinc-800 dark:text-zinc-300">
                Socket: {socketStatus}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold dark:bg-zinc-800 dark:text-zinc-300">
                Updated: {lastUpdatedLabel}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 dark:bg-zinc-900 dark:border-zinc-800">
              <TrackSwitcher
                className="text-[11px] font-semibold tracking-[0.4em] text-blue-500 dark:text-blue-400"
                navigateOnSelect={false}
              />
            </div>
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-200"
            >
              <option value="live">Live</option>
              <option value="history">Historical</option>
            </select>
            <select
              value={lap}
              onChange={(event) => setLap(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-200"
              disabled={!laps.length}
            >
              {laps.map((lapOption, i) => (
                <option key={`${lapOption.lap}-${i}`} value={lapOption.lap}>
                  Lap {lapOption.lap}
                </option>
              ))}
            </select>
            <Select
              value={driver}
              onChange={setDriver}
              options={drivers.map((d) => d.name)}
              disabled={!drivers.length}
              placeholder="Select Driver"
            />
          </div>
        </header>

        <div className="space-y-6">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none transition-all">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Speed vs Distance
                </h2>
                <p className="text-sm text-slate-500 dark:text-zinc-400">
                  Live speed trace across circuit distance.
                </p>
              </div>
              <span className="text-xs font-medium uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">
                {mode}
              </span>
            </div>
            <div className="mt-6 h-56">
              {hasHistory ? (
                <LineChart
                  labels={speedChart.labels}
                  datasets={speedChart.datasets}
                  options={speedOptions}
                  height={224}
                />
              ) : (
                <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-blue-200 bg-slate-50 text-sm text-slate-500 dark:bg-zinc-900/50 dark:border-zinc-800 dark:text-zinc-400">
                  Waiting for live telemetry…
                </div>
              )}
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none transition-all">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Throttle vs Brake Pressure
                </h2>
                <p className="text-sm text-slate-500 dark:text-zinc-400">
                  Overlay comparison of driver inputs.
                </p>
              </div>
              <span className="text-xs font-medium uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">
                {mode}
              </span>
            </div>
            <div className="mt-6 h-56">
              {hasHistory ? (
                <LineChart
                  labels={throttleBrakeChart.labels}
                  datasets={throttleBrakeChart.datasets}
                  options={throttleOptions}
                  height={224}
                />
              ) : (
                <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-blue-200 bg-slate-50 text-sm text-slate-500 dark:bg-zinc-900/50 dark:border-zinc-800 dark:text-zinc-400">
                  Waiting for live telemetry…
                </div>
              )}
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none transition-all">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Acceleration & Steering
                </h2>
                <p className="text-sm text-slate-500 dark:text-zinc-400">
                  Lateral/longitudinal forces vs steering angle.
                </p>
              </div>
              <span className="text-xs font-medium uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">
                {mode}
              </span>
            </div>
            <div className="mt-6 h-56">
              {hasHistory ? (
                <LineChart
                  labels={accelerationChart.labels}
                  datasets={accelerationChart.datasets}
                  options={accelerationOptions}
                  height={224}
                />
              ) : (
                <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-blue-200 bg-slate-50 text-sm text-slate-500 dark:bg-zinc-900/50 dark:border-zinc-800 dark:text-zinc-400">
                  Waiting for live telemetry…
                </div>
              )}
            </div>
          </article>
        </div>
      </section>

      <aside className="space-y-6">
        <AIInsightPanel telemetry={telemetry} lapData={currentLapData} />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none transition-all">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Track Map Overlay
            </h2>
            <button
              type="button"
              onClick={() => setShowTrail((v) => !v)}
              className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-900/30"
              aria-pressed={showTrail}
            >
              {showTrail ? "Hide Trail" : "Show Trail"}
            </button>
          </div>
          <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
            Displays latest vehicle position with motion trail by sector.
          </p>
          <div className="mt-6 h-64 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:bg-black dark:border-zinc-800">
            <LiveTrackMap
              track={activeTrack}
              telemetry={telemetry}
              history={history}
              showTrail={showTrail}
              gpsBounds={activeTrack?.gps_bounds}
            />
          </div>
          <button
            type="button"
            onClick={() => navigate("/comparison")}
            className="mt-6 w-full rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow transition hover:from-blue-600 hover:to-indigo-600"
          >
            Compare Drivers
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none transition-all">
          <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">
            Live Metrics
          </h3>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm text-slate-600 dark:text-zinc-300">
            {metrics.map(([label, value]) => (
              <div key={label}>
                <dt className="font-medium text-slate-500 dark:text-zinc-400">
                  {label}
                </dt>
                <dd className="text-slate-900 dark:text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>
    </div>
  );
}
