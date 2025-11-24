import { useEffect, useMemo, useState } from "react";
import { useTrack } from "../context/TrackContext.jsx";
import {
  fetchDriverComparison,
  fetchDriverOverlay,
} from "../services/driver.js";
import LineChart from "../components/charts/LineChart.jsx";
import HeatmapBar from "../components/charts/HeatmapBar.jsx";
import Select from "../components/ui/Select.jsx";

const tabs = ["Speed", "Throttle", "Braking", "Corners"];

export default function DriverComparison() {
  const { trackId } = useTrack();
  const [driverOne, setDriverOne] = useState("");
  const [driverTwo, setDriverTwo] = useState("");
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const [allDrivers, setAllDrivers] = useState([]);
  const [delta, setDelta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [overlay, setOverlay] = useState(null);

  async function loadComparison(a, b) {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDriverComparison({
        driverA: a || undefined,
        driverB: b || undefined,
        track: trackId,
      });
      setAllDrivers(data.allDrivers || []);
      if (!a && data.driverA?.name) setDriverOne(data.driverA.name);
      if (!b && data.driverB?.name) setDriverTwo(data.driverB.name);
      setDelta(data.deltaBestLap ?? null);
    } catch (err) {
      setError(
        typeof err === "string"
          ? err
          : err?.detail || "Failed to load comparison"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadComparison(driverOne, driverTwo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackId]);

  useEffect(() => {
    if (driverOne && driverTwo) {
      if (driverOne !== driverTwo) {
        loadComparison(driverOne, driverTwo);
      }
      fetchDriverOverlay({
        driverA: driverOne,
        driverB: driverTwo,
        track: trackId,
        length: 120,
      })
        .then(setOverlay)
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverOne, driverTwo]);

  const driverNames = useMemo(
    () => allDrivers.map((d) => d.name),
    [allDrivers]
  );

  const speedChart = useMemo(() => {
    if (!overlay) return null;
    const labels = overlay.labels.map((i) => `${i}`);
    return {
      labels,
      datasets: [
        {
          label: `${overlay.driverA} Speed`,
          data: overlay.speed.a,
          borderColor: "#2563eb",
          backgroundColor: "rgba(37,99,235,0.2)",
          fill: false,
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: `${overlay.driverB} Speed`,
          data: overlay.speed.b,
          borderColor: "#10b981",
          backgroundColor: "rgba(16,185,129,0.2)",
          fill: false,
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: "Delta (A - B)",
          data: overlay.speed.delta,
          borderColor: "#f59e0b",
          borderDash: [6, 6],
          yAxisID: "y1",
          pointRadius: 0,
          tension: 0.2,
        },
      ],
    };
  }, [overlay]);

  const percentAxis = useMemo(
    () => ({
      scales: {
        y: {
          suggestedMin: 0,
          suggestedMax: 100,
          ticks: { callback: (v) => `${v}%` },
        },
        y1: { position: "right", grid: { drawOnChartArea: false } },
      },
    }),
    []
  );

  const speedAxis = useMemo(
    () => ({
      scales: {
        y: { title: { display: true, text: "Speed" } },
        y1: { position: "right", grid: { drawOnChartArea: false } },
      },
    }),
    []
  );

  const thrChart = useMemo(() => {
    if (!overlay) return null;
    const labels = overlay.labels.map((i) => `${i}`);
    return {
      labels,
      datasets: [
        {
          label: `${overlay.driverA} Throttle`,
          data: overlay.throttle.a,
          borderColor: "#22c55e",
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: `${overlay.driverB} Throttle`,
          data: overlay.throttle.b,
          borderColor: "#ef4444",
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: "Delta (A - B)",
          data: overlay.throttle.delta,
          borderColor: "#f59e0b",
          borderDash: [6, 6],
          yAxisID: "y1",
          pointRadius: 0,
          tension: 0.2,
        },
      ],
    };
  }, [overlay]);

  const brkChart = useMemo(() => {
    if (!overlay) return null;
    const labels = overlay.labels.map((i) => `${i}`);
    return {
      labels,
      datasets: [
        {
          label: `${overlay.driverA} Brake`,
          data: overlay.brake.a,
          borderColor: "#0ea5e9",
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: `${overlay.driverB} Brake`,
          data: overlay.brake.b,
          borderColor: "#a855f7",
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: "Delta (A - B)",
          data: overlay.brake.delta,
          borderColor: "#f59e0b",
          borderDash: [6, 6],
          yAxisID: "y1",
          pointRadius: 0,
          tension: 0.2,
        },
      ],
    };
  }, [overlay]);

  const cornersChart = useMemo(() => {
    if (!overlay || !overlay.corners) return null;
    const labels = overlay.labels.map((i) => `${i}`);
    return {
      labels,
      datasets: [
        {
          label: `${overlay.driverA} Corner Intensity`,
          data: overlay.corners.a,
          borderColor: "#3b82f6",
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: `${overlay.driverB} Corner Intensity`,
          data: overlay.corners.b,
          borderColor: "#8b5cf6",
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: "Delta (A - B)",
          data: overlay.corners.delta,
          borderColor: "#f59e0b",
          borderDash: [6, 6],
          yAxisID: "y1",
          pointRadius: 0,
          tension: 0.2,
        },
      ],
    };
  }, [overlay]);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">
            Driver Comparison
          </p>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white">
            Analyze Performance Side-by-Side
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Select
            value={driverOne}
            onChange={setDriverOne}
            options={driverNames}
            placeholder="Driver A"
          />
          <span className="text-slate-400 dark:text-zinc-500">vs</span>
          <Select
            value={driverTwo}
            onChange={setDriverTwo}
            options={driverNames}
            placeholder="Driver B"
          />
        </div>
      </header>

      <nav className="flex flex-wrap gap-3 text-sm font-semibold">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-xl px-4 py-2 transition ${
              activeTab === tab
                ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow"
                : "border border-slate-200 bg-white text-slate-500 hover:border-blue-200 hover:text-blue-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:border-blue-500 dark:hover:text-blue-400"
            }`}
          >
            {tab}
          </button>
        ))}
      </nav>

      <section className="grid gap-6 lg:grid-cols-[1.6fr,1fr]">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {activeTab} Overlay
            </h2>
            <span className="text-xs font-medium uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">
              {driverOne || "—"} vs {driverTwo || "—"}
            </span>
          </div>
          <div className="mt-6 h-64">
            {loading ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-blue-200 bg-slate-50 text-sm text-slate-500 dark:bg-zinc-800/50 dark:border-zinc-700 dark:text-zinc-400">
                Loading comparison…
              </div>
            ) : error ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-red-200 bg-red-50 text-sm text-red-600 dark:bg-red-900/10 dark:border-red-900/30 dark:text-red-400">
                {String(error)}
              </div>
            ) : !overlay ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-blue-200 bg-slate-50 text-sm text-slate-500 dark:bg-zinc-800/50 dark:border-zinc-700 dark:text-zinc-400">
                Waiting for overlay data…
              </div>
            ) : activeTab === "Speed" ? (
              <LineChart
                labels={speedChart.labels}
                datasets={speedChart.datasets}
                options={speedAxis}
                height={256}
              />
            ) : activeTab === "Throttle" ? (
              <LineChart
                labels={thrChart.labels}
                datasets={thrChart.datasets}
                options={percentAxis}
                height={256}
              />
            ) : activeTab === "Braking" ? (
              <LineChart
                labels={brkChart.labels}
                datasets={brkChart.datasets}
                options={percentAxis}
                height={256}
              />
            ) : (
              <LineChart
                labels={cornersChart?.labels}
                datasets={cornersChart?.datasets}
                options={percentAxis}
                height={256}
              />
            )}
          </div>
          <p className="mt-4 text-sm text-slate-500 dark:text-zinc-500">
            Delta traces plot A - B (right axis).
          </p>
        </article>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none">
            <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">
              Metric Highlights
            </h3>
            <dl className="mt-4 space-y-3 text-sm text-slate-600 dark:text-zinc-300">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-zinc-400">
                  Best Lap Delta
                </dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {delta === null ? "—" : `${delta.toFixed(3)} s`}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-zinc-400">
                  {driverOne || "Driver A"} Best Lap
                </dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {formatBestLap(
                    allDrivers.find((d) => d.name === driverOne)?.bestLap
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-zinc-400">
                  {driverTwo || "Driver B"} Best Lap
                </dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {formatBestLap(
                    allDrivers.find((d) => d.name === driverTwo)?.bestLap
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)] dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none">
            <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">
              Heatmap Differences
            </h3>
            <div className="mt-4">
              <HeatmapBar
                deltaData={overlay?.speed?.delta || []}
                driverAName={driverOne || "Driver A"}
                driverBName={driverTwo || "Driver B"}
                metric="Speed"
              />
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

function formatBestLap(value) {
  if (value == null || Number.isNaN(value)) return "—";
  const s = Number(value);
  const mins = Math.floor(s / 60);
  const secs = (s % 60).toFixed(3).padStart(6, "0");
  return `${mins}:${secs}`;
}
