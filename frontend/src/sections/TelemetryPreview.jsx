import { useEffect, useMemo, useRef, useState } from 'react';

function useSyntheticLap(durationMs = 12000) {
  const start = useRef(performance.now());
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let raf;
    const loop = () => {
      const now = performance.now();
      const t = ((now - start.current) % durationMs) / durationMs;
      setTick(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [durationMs]);

  const speed = useMemo(() => {
    const base = 160 + 30 * Math.sin(2 * Math.PI * tick * 3);
    const corner = 40 * (Math.sin(2 * Math.PI * (tick * 4 + 0.15)) + 1) / 2;
    return Math.max(60, base - corner);
  }, [tick]);

  const throttle = useMemo(() => {
    const r = 70 + 25 * Math.sin(2 * Math.PI * (tick * 2.2 + 0.05));
    return Math.max(0, Math.min(100, r));
  }, [tick]);

  const brake = useMemo(() => {
    const p = 60 * Math.max(0, Math.sin(2 * Math.PI * (tick * 4.0 + 0.35)));
    return Math.max(0, Math.min(100, p));
  }, [tick]);

  const gear = useMemo(() => {
    const seq = [2, 3, 4, 5, 6, 5, 4, 3];
    const idx = Math.floor(tick * seq.length) % seq.length;
    return seq[idx];
  }, [tick]);

  return { tick, speed, throttle, brake, gear };
}

function SpeedStrip({ value }) {
  return (
    <div className="text-center">
      <div className="text-4xl font-semibold tracking-tight">{Math.round(value)}<span className="text-slate-500 text-base ml-1">km/h</span></div>
    </div>
  );
}

function Bars({ throttle, brake }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-4">
      <div>
        <div className="text-xs font-medium text-slate-500">Throttle</div>
        <div className="mt-1 h-2.5 w-full rounded-full bg-emerald-100">
          <div className="h-2.5 rounded-full bg-emerald-500 transition-[width] duration-150" style={{ width: `${throttle}%` }} />
        </div>
      </div>
      <div>
        <div className="text-xs font-medium text-slate-500">Brake</div>
        <div className="mt-1 h-2.5 w-full rounded-full bg-rose-100">
          <div className="h-2.5 rounded-full bg-rose-500 transition-[width] duration-150" style={{ width: `${brake}%` }} />
        </div>
      </div>
    </div>
  );
}

function MiniChart({ value }) {
  const canvasRef = useRef(null);
  const bufferRef = useRef([]);

  useEffect(() => {
    bufferRef.current = [...bufferRef.current.slice(-149), value];
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#eef2ff';
    ctx.fillRect(0, 0, w, h);
    const data = bufferRef.current;
    if (data.length < 2) return;
    const min = 40, max = 220;
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = (i / 150) * w;
      const y = h - ((v - min) / (max - min)) * h;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }, [value]);

  return <canvas ref={canvasRef} width={420} height={132} className="w-full rounded-lg bg-indigo-50" />;
}

function TrackTrace({ t }) {
  const pathRef = useRef(null);
  const [pt, setPt] = useState({ x: 0, y: 0 });
  const [trail, setTrail] = useState([]);

  useEffect(() => {
    const el = pathRef.current;
    if (!el) return;
    const len = el.getTotalLength();
    const p = el.getPointAtLength(t * len);
    setPt({ x: p.x, y: p.y });
    setTrail((prev) => {
      const next = [...prev, { x: p.x, y: p.y, a: 1 }].slice(-50);
      return next.map((n, i, arr) => ({ ...n, a: i / arr.length }));
    });
  }, [t]);

  return (
    <svg viewBox="0 0 800 520" className="h-72 w-full">
      <defs>
        <linearGradient id="trk" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#111827" />
          <stop offset="100%" stopColor="#111827" />
        </linearGradient>
      </defs>
      {/* COTA-like outline */}
      <path
        ref={pathRef}
        d="M80,340 C100,480 200,500 320,480 C380,470 430,440 470,410 C520,370 560,330 620,320 C690,305 740,330 760,360 L735,395 C710,365 675,355 620,368 C560,382 520,430 475,465 C430,498 370,520 300,512 C220,503 145,470 115,410 C90,360 90,320 100,285 C110,250 140,220 190,205 C230,193 270,200 300,215 C335,233 355,255 380,270 C405,285 440,290 470,280 C500,270 520,255 540,240 C560,225 580,215 605,212 C640,208 675,218 700,235 L720,205 C675,175 640,168 600,172 C565,175 535,192 510,210 C485,228 465,245 430,255 C390,266 350,258 320,240 C290,220 265,195 220,188 C165,179 120,205 95,240 C65,285 60,330 80,340 Z"
        fill="none"
        stroke="url(#trk)"
        strokeWidth="14"
        strokeLinecap="round"
      />

      {/* Start/Finish short blue segment near T20 area */}
      <path d="M95,338 L125,330" stroke="#60a5fa" strokeWidth="6" fill="none" />
      {/* S/F tick */}
      <path d="M112,332 L112,318" stroke="#ef4444" strokeWidth="6" />

      {/* Sector labels */}
      <text x="200" y="500" fontSize="28" fill="#ef4444" fontWeight="600">S1</text>
      <text x="690" y="260" fontSize="28" fill="#ef4444" fontWeight="600">S2</text>
      <text x="260" y="370" fontSize="28" fill="#ef4444" fontWeight="600">S3</text>

      {/* Trail and car */}
      {trail.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="4" fill="rgba(59,130,246,1)" opacity={p.a * 0.7} />
      ))}
      <g transform={`translate(${pt.x}, ${pt.y})`}>
        <circle r="9" fill="#2563eb" />
        <circle r="16" fill="#2563eb" opacity="0.12" />
      </g>
    </svg>
  );
}

export default function TelemetryPreview() {
  const { tick, speed, throttle, brake, gear } = useSyntheticLap();
  const flashGear = useMemo(() => (Math.floor(tick * 8) % 2 === 0), [tick]);

  return (
    <section id="learn" className="relative overflow-hidden px-4 py-20 sm:px-10 bg-transparent">
      <div className="relative mx-auto max-w-6xl w-full">
        <div className="rounded-3xl bg-gradient-to-br from-slate-50 to-slate-100 p-6 sm:p-10 ring-1 ring-slate-200 dark:from-black dark:to-zinc-900 dark:ring-zinc-800 transition-all">
          <div className="grid gap-6 rounded-2xl bg-white p-6 sm:p-8 md:grid-cols-[1.6fr,1fr] md:min-h-[420px] dark:bg-zinc-900 transition-all">
            <div className="flex items-center justify-center">
              <TrackTrace t={tick} />
            </div>
            <div className="flex flex-col justify-center">
              <MiniChart value={speed} />
              <div className="text-center mt-4">
                <div className="text-4xl font-semibold tracking-tight text-slate-900 dark:text-white">
                  {Math.round(speed)}<span className="text-slate-500 text-base ml-1 dark:text-zinc-400">km/h</span>
                </div>
              </div>
              <Bars throttle={throttle} brake={brake} />
              <div className="mt-3 flex items-center gap-3">
                <div className={`text-2xl font-semibold ${flashGear ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-800 dark:text-zinc-200'}`}>G{gear}</div>
                <div className="text-xs font-medium uppercase tracking-[0.3em] text-blue-700 dark:text-blue-400">Live Telemetry Visualization</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
