import { useEffect, useMemo, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Tooltip,
  useMap,
} from "react-leaflet";

export default function TrackMapView({
  track,
  history = [],
  mode,
  driver,
  lap,
  showTrail = false,
}) {
  const containerRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const resize = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    resize();
    const obs = new ResizeObserver(resize);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Temporary trail using index and speed (or distance) to create variation until GPS is available
  const points = useMemo(() => {
    const n = history.length;
    if (!n || size.w === 0 || size.h === 0) return "";
    const maxSpeed = Math.max(
      ...history.map((s) => (Number.isFinite(s.speed) ? s.speed : 0)),
      1
    );
    return history
      .map((s, i) => {
        const t = i / Math.max(n - 1, 1);
        const x = 16 + t * (size.w - 32);
        // Map speed to vertical undulation
        const sp = Number.isFinite(s.speed) ? s.speed : 0;
        const yBase = size.h * 0.55;
        const y = yBase - (sp / maxSpeed) * (size.h * 0.35);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [history, size.w, size.h]);

  // GPS points for live map
  const gpsPoints = useMemo(() => {
    return history
      .filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lon))
      .map((s) => [s.lat, s.lon]);
  }, [history]);

  const lastGps = gpsPoints.length ? gpsPoints[gpsPoints.length - 1] : null;
  const lastSampleWithGps = useMemo(() => {
    const pts = history.filter(
      (s) => Number.isFinite(s.lat) && Number.isFinite(s.lon)
    );
    return pts.length ? pts[pts.length - 1] : null;
  }, [history]);

  const mapSrc = track?.mapAsset || track?.map || "/maps/placeholder.png";

  // Build sector-colored segments for the trail (S1/S2/S3 cycling)
  const segments = useMemo(() => {
    const pts = gpsPoints;
    if (pts.length < 2) return [];
    const n = pts.length;
    const s = Math.max(1, Math.floor(n / 3));
    const ranges = [
      { start: 0, end: Math.min(n - 1, s) },
      { start: Math.min(n - 1, s), end: Math.min(n - 1, 2 * s) },
      { start: Math.min(n - 1, 2 * s), end: n - 1 },
    ];
    const colors = ["#22c55e", "#f59e0b", "#3b82f6"];
    return ranges
      .map((r, idx) => ({
        color: colors[idx % colors.length],
        points: pts.slice(r.start, r.end + 1),
      }))
      .filter((seg) => seg.points.length > 1);
  }, [gpsPoints]);

  // If GPS exists, render live map
  if (gpsPoints.length) {
    return (
      <div
        ref={containerRef}
        className="relative h-64 w-full overflow-hidden rounded-xl"
      >
        <MapContainer
          center={lastGps}
          zoom={16}
          minZoom={12}
          maxZoom={18}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {showTrail &&
            segments.map((seg, i) => (
              <Polyline
                key={i}
                positions={seg.points}
                pathOptions={{ color: seg.color, weight: 3, opacity: 0.9 }}
              />
            ))}
          {lastGps && (
            <>
              {/* Pulse ring */}
              <CircleMarker
                center={lastGps}
                radius={10}
                pathOptions={{
                  color: "#3b82f6",
                  weight: 2,
                  fillOpacity: 0,
                  className: "animate-ping",
                }}
              />
              {/* Main car marker */}
              <CircleMarker
                center={lastGps}
                radius={7}
                pathOptions={{
                  color: "#ffffff",
                  weight: 3,
                  fillColor: "#1d4ed8",
                  fillOpacity: 1,
                }}
              />
            </>
          )}
          {/* Heading arrow (short line in heading direction) */}
          {lastSampleWithGps?.heading != null &&
            Number.isFinite(lastSampleWithGps.heading) &&
            lastGps &&
            (() => {
              const lat = lastSampleWithGps.lat;
              const lon = lastSampleWithGps.lon;
              const meters = 40; // arrow length
              const latScale = 111_320.0;
              const lonScale =
                latScale *
                Math.max(0.1, Math.abs(Math.cos((lat * Math.PI) / 180)));
              const rad = (lastSampleWithGps.heading * Math.PI) / 180; // 0=north
              const dy = (meters * Math.cos(rad)) / latScale;
              const dx = (meters * Math.sin(rad)) / lonScale;
              const tip = [lat + dy, lon + dx];
              return (
                <Polyline
                  positions={[[lat, lon], tip]}
                  pathOptions={{ color: "#1d4ed8", weight: 3, opacity: 0.9 }}
                />
              );
            })()}
          {/* Sector labels at segment midpoints */}
          {showTrail &&
            segments.map((seg, i) => {
              const mid = seg.points[Math.floor(seg.points.length / 2)];
              return (
                <Tooltip
                  key={`label-${i}`}
                  permanent
                  direction="top"
                  offset={[0, -8]}
                  opacity={0.9}
                  position={mid}
                >
                  <span style={{ color: seg.color, fontWeight: 700 }}>{`S${
                    i + 1
                  }`}</span>
                </Tooltip>
              );
            })}
          <FitToTrail points={gpsPoints} />
        </MapContainer>

        {/* Timestamp overlay - top left */}
        {lastSampleWithGps?.timestamp && (
          <div className="pointer-events-none absolute left-2 top-2 rounded-md bg-white px-2 py-1 text-xs font-semibold text-slate-700 shadow-md">
            {new Date(lastSampleWithGps.timestamp).toLocaleTimeString()}
          </div>
        )}

        {/* Lap/Doc number overlay - top right */}
        {lap && (
          <div className="pointer-events-none absolute right-2 top-2 rounded-md bg-white px-2 py-1 text-xs font-semibold text-slate-700 shadow-md">
            Lap: {lap}
          </div>
        )}

        {/* GPS source indicator - bottom left */}
        <div className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 shadow">
          GPS: Live
        </div>

        {/* Speed indicator - bottom right */}
        {lastSampleWithGps?.speed != null && (
          <div className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-white/90 px-2 py-1 text-xs font-bold text-blue-600 shadow">
            {Math.round(lastSampleWithGps.speed)} km/h
          </div>
        )}
      </div>
    );
  }

  // Fallback: static image with synthetic trail
  return (
    <div
      ref={containerRef}
      className="relative h-64 w-full overflow-hidden bg-slate-100"
    >
      {/* Overlay: motion trail (rendered behind the map image) */}
      <svg
        className="absolute inset-0 z-0 h-full w-full"
        viewBox={`0 0 ${size.w} ${size.h}`}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="trail" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        {showTrail && points && (
          <polyline
            points={points}
            fill="none"
            stroke="url(#trail)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.9"
          />
        )}
      </svg>

      {/* Track background image above the trail */}
      <img
        src={mapSrc}
        alt={track?.name ? `${track.name} map` : "Track map"}
        className="absolute inset-0 z-10 h-full w-full object-contain"
        onError={(e) => {
          // Graceful fallback to gradient if asset missing
          e.currentTarget.style.display = "none";
          const parent = e.currentTarget.parentElement;
          if (parent)
            parent.classList.add(
              "bg-gradient-to-br",
              "from-blue-50",
              "via-white",
              "to-blue-100"
            );
        }}
      />

      {/* Marker for latest sample */}
      {showTrail && history.length > 1 && (
        <Marker
          size={size}
          sample={history[history.length - 1]}
          index={history.length - 1}
          count={history.length}
        />
      )}
    </div>
  );
}

function FitToTrail({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) {
      map.fitBounds(points, { padding: [20, 20] });
    } else if (points.length === 1) {
      map.setView(points[0], 16);
    }
  }, [map, points]);
  return null;
}

function Marker({ size, sample, index, count }) {
  const maxSpeed = 1 + Math.max(sample?.speed || 0, 1);
  const t = count > 1 ? index / (count - 1) : 0;
  const x = 16 + t * (size.w - 32);
  const yBase = size.h * 0.55;
  const y = yBase - (sample?.speed / maxSpeed) * (size.h * 0.35);
  return (
    <div
      className="absolute -translate-x-1/2 -translate-y-1/2 transform"
      style={{ left: `${x}px`, top: `${y}px` }}
      aria-label="vehicle-marker"
    >
      <div className="h-3 w-3 rounded-full bg-blue-600 ring-4 ring-blue-400/40" />
    </div>
  );
}
