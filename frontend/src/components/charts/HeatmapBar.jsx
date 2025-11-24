import { useMemo } from "react";

/**
 * HeatmapBar - Displays a horizontal bar heatmap showing performance differences
 * @param {Array<number>} deltaData - Array of delta values (positive = driverA faster, negative = driverB faster)
 * @param {string} driverAName - Name of driver A
 * @param {string} driverBName - Name of driver B
 * @param {string} metric - The metric being displayed (e.g., "Speed", "Throttle")
 */
export default function HeatmapBar({
  deltaData = [],
  driverAName = "Driver A",
  driverBName = "Driver B",
  metric = "Speed",
}) {
  const segments = useMemo(() => {
    if (!deltaData || deltaData.length === 0) return [];

    // Find min and max for normalization
    const maxAbsDelta = Math.max(...deltaData.map(Math.abs));

    if (maxAbsDelta === 0) return [];

    return deltaData.map((delta, index) => {
      const isPositive = delta > 0;
      const intensity = Math.abs(delta) / maxAbsDelta;

      // Color based on direction
      const color = isPositive
        ? `rgba(34, 197, 94, ${0.3 + intensity * 0.7})` // green-500 with varying opacity
        : `rgba(239, 68, 68, ${0.3 + intensity * 0.7})`; // red-500 with varying opacity

      return {
        index,
        delta,
        color,
        intensity,
        isPositive,
      };
    });
  }, [deltaData]);

  if (segments.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-blue-200 bg-slate-50 text-sm text-slate-500 dark:bg-zinc-800/50 dark:border-zinc-700 dark:text-zinc-400">
        No data available
      </div>
    );
  }

  const segmentWidth = `${100 / segments.length}%`;

  return (
    <div className="space-y-3">
      {/* Heatmap Bar */}
      <div className="relative h-12 overflow-hidden rounded-lg border border-slate-200 dark:border-zinc-700">
        <div className="flex h-full">
          {segments.map((segment) => (
            <div
              key={segment.index}
              className="group relative transition-all hover:z-10"
              style={{
                width: segmentWidth,
                backgroundColor: segment.color,
              }}
            >
              {/* Tooltip on hover */}
              <div className="invisible absolute -top-12 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-xs text-white opacity-0 transition-all group-hover:visible group-hover:opacity-100 dark:bg-white dark:text-slate-900">
                {segment.isPositive ? "+" : ""}
                {segment.delta.toFixed(1)}
                <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-slate-900 dark:border-t-white" />
              </div>
            </div>
          ))}
        </div>

        {/* Start/Finish labels */}
        <div className="absolute inset-x-0 -bottom-6 flex justify-between text-xs text-slate-500 dark:text-zinc-400">
          <span>Start</span>
          <span>Finish</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 pt-4 text-xs text-slate-600 dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm bg-green-500" />
          <span>{driverAName} faster</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm bg-red-500" />
          <span>{driverBName} faster</span>
        </div>
      </div>

      {/* Description */}
      <p className="text-center text-xs text-slate-500 dark:text-zinc-500">
        {metric} delta across lap progression
      </p>
    </div>
  );
}
