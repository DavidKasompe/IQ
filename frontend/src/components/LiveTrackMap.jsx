import { useEffect, useMemo, useRef, useState } from "react";

/**
 * LiveTrackMap - Professional racing circuit visualization
 * Displays static track layout with live vehicle position
 */
export default function LiveTrackMap({
  track,
  telemetry,
  history = [],
  showTrail = true,
  gpsBounds = null,
}) {
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  const mapSrc = track?.mapAsset || track?.map || "/maps/placeholder.png";

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const { clientWidth, clientHeight } = containerRef.current;
        setDimensions({ width: clientWidth, height: clientHeight });
      }
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  const bounds = gpsBounds || {
    lat_min: 33.546,
    lat_max: 33.559,
    lon_min: -86.065,
    lon_max: -86.048,
  };

  const gpsToPixel = (lat, lon) => {
    if (!lat || !lon || !dimensions.width || !dimensions.height) return null;

    const x = (lon - bounds.lon_min) / (bounds.lon_max - bounds.lon_min);
    const y = 1 - (lat - bounds.lat_min) / (bounds.lat_max - bounds.lat_min);

    const padding = 20;
    const px = padding + x * (dimensions.width - 2 * padding);
    const py = padding + y * (dimensions.height - 2 * padding);

    return { x: px, y: py };
  };

  const trailPoints = useMemo(() => {
    return history
      .filter((s) => s.lat != null && s.lon != null)
      .map((s, idx) => {
        const pos = gpsToPixel(s.lat, s.lon);
        return pos ? { ...pos, speed: s.speed, index: idx } : null;
      })
      .filter((p) => p !== null);
  }, [history, dimensions]);

  const carPosition = useMemo(() => {
    if (!telemetry?.lat || !telemetry?.lon) return null;
    return gpsToPixel(telemetry.lat, telemetry.lon);
  }, [telemetry, dimensions]);

  const sectorLabels = useMemo(() => {
    if (trailPoints.length < 6) return [];
    const third = Math.floor(trailPoints.length / 3);
    return [
      {
        label: "S1",
        pos: trailPoints[Math.floor(third / 2)],
        color: "#ef4444",
      },
      {
        label: "S2",
        pos: trailPoints[third + Math.floor(third / 2)],
        color: "#ef4444",
      },
      {
        label: "S3",
        pos: trailPoints[2 * third + Math.floor(third / 2)],
        color: "#ef4444",
      },
    ];
  }, [trailPoints]);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden rounded-xl bg-white dark:bg-zinc-900"
    >
      {/* Track image */}
      <img
        src={mapSrc}
        alt={track?.name || "Track map"}
        className="absolute inset-0 h-full w-full object-contain"
        style={{ opacity: 0.95 }}
      />

      {/* SVG overlay */}
      <svg
        className="absolute inset-0 h-full w-full"
        style={{ pointerEvents: "none" }}
      >
        {/* Trail - smooth blue line */}
        {showTrail && trailPoints.length > 1 && (
          <polyline
            points={trailPoints.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.8"
          />
        )}

        {/* Car marker */}
        {carPosition && (
          <g>
            <circle
              cx={carPosition.x}
              cy={carPosition.y}
              r="10"
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              opacity="0.3"
            />
            <circle
              cx={carPosition.x}
              cy={carPosition.y}
              r="6"
              fill="#3b82f6"
              stroke="#ffffff"
              strokeWidth="2"
            />
          </g>
        )}

        {/* Sector labels */}
        {sectorLabels.map(
          (sector, i) =>
            sector.pos && (
              <text
                key={i}
                x={sector.pos.x}
                y={sector.pos.y - 15}
                fill={sector.color}
                fontSize="14"
                fontWeight="700"
                textAnchor="middle"
              >
                {sector.label}
              </text>
            )
        )}

        {/* Start/Finish line */}
        {trailPoints.length > 0 && (
          <text
            x={trailPoints[0].x - 20}
            y={trailPoints[0].y}
            fill="#3b82f6"
            fontSize="12"
            fontWeight="700"
            textAnchor="end"
          >
            L
          </text>
        )}
      </svg>

      {/* Minimal overlays */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-between px-4">
        <div className="rounded-md bg-white/95 px-2 py-1 text-[10px] font-semibold text-emerald-600 shadow-sm dark:bg-zinc-800/95">
          {telemetry?.lat && telemetry?.lon ? "GPS: Live" : "GPS: No Data"}
        </div>
        {telemetry?.speed != null && (
          <div className="rounded-md bg-white/95 px-2 py-1 text-xs font-semibold text-blue-600 shadow-sm dark:bg-zinc-800/95">
            {Math.round(telemetry.speed)} km/h
          </div>
        )}
      </div>
    </div>
  );
}
