import { useMemo, useRef, useState } from 'react';
import { TRACKS } from '../config/tracks.js';
import { HTTP_BASE_URL, API_PREFIX } from '../services/api.js';

const ALL_TIRES = ['Soft', 'Medium', 'Hard'];

export default function RaceStrategy() {
  const [trackId, setTrackId] = useState(TRACKS[0]?.id || 'barber');
  const [raceType, setRaceType] = useState('laps');
  const [fuelPerLap, setFuelPerLap] = useState(2.6);
  const [tankSize, setTankSize] = useState(100);
  const [pitLossSeconds, setPitLossSeconds] = useState(22);
  const [tires, setTires] = useState(['Soft', 'Medium']);
  const [scenario, setScenario] = useState('Undercut candidate around mid-race; avoid traffic.');
  const [units] = useState(() => localStorage.getItem('units') || 'metric');

  const [isLoading, setIsLoading] = useState(false);
  const [liveText, setLiveText] = useState('');
  const [planJson, setPlanJson] = useState(null);
  const [rationale, setRationale] = useState('');
  const abortRef = useRef(null);

  const tireToggles = useMemo(() => ALL_TIRES.map((t) => ({ name: t, checked: tires.includes(t) })), [tires]);

  function toggleTire(name) {
    setTires((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));
  }

  function extractFirstJsonObject(text) {
    const start = text.indexOf('{');
    if (start === -1) return null;
    let depth = 0;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (ch === '{') depth++;
      if (ch === '}') {
        depth--;
        if (depth === 0) {
          const slice = text.slice(start, i + 1);
          try {
            return JSON.parse(slice);
          } catch {
            return null;
          }
        }
      }
    }
    return null;
  }

  // Helper to render tire icon/color
  const getTireColor = (compound) => {
    switch (compound?.toLowerCase()) {
      case 'soft': return 'text-red-500 border-red-200 bg-red-50';
      case 'medium': return 'text-yellow-600 border-yellow-200 bg-yellow-50';
      case 'hard': return 'text-zinc-600 border-zinc-200 bg-zinc-50';
      default: return 'text-zinc-600 border-zinc-200 bg-zinc-50';
    }
  };

  async function generateStrategy() {
    if (!tires.length) return;
    setIsLoading(true);
    setLiveText('');
    setPlanJson(null);
    setRationale('');
    const controller = new AbortController();
    abortRef.current = controller;

    // Convert units if necessary
    const fuelPerLapMetric = units === 'imperial' ? fuelPerLap * 3.78541 : fuelPerLap;
    const tankSizeMetric = units === 'imperial' ? tankSize * 3.78541 : tankSize;

    try {
      const resp = await fetch(`${HTTP_BASE_URL}${API_PREFIX}/strategy/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          trackId, 
          raceType, 
          fuelPerLap: fuelPerLapMetric, 
          tankSize: tankSizeMetric, 
          pitLossSeconds, 
          tireOptions: tires, 
          scenario 
        }),
        signal: controller.signal,
      });
      if (!resp.ok || !resp.body) throw new Error(`HTTP ${resp.status}`);

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const msg = JSON.parse(line);
            if (msg.type === 'message' && msg.chunk) {
              fullContent += msg.chunk;
              
              // Real-time parsing attempt
              const parts = fullContent.split('### Rationale');
              if (parts.length > 1) {
                 // We have rationale started
                 const jsonPart = parts[0];
                 const rationalePart = parts.slice(1).join('### Rationale');
                 setRationale(rationalePart.trim());
                 
                 if (!planJson) {
                   const obj = extractFirstJsonObject(jsonPart);
                   if (obj && obj.plan) setPlanJson(obj.plan);
                 }
              } else {
                 // Still in potential JSON phase
                 // Try to parse JSON if it looks complete enough (ends with } and newlines)
                 if (fullContent.trim().endsWith('}')) {
                    const obj = extractFirstJsonObject(fullContent);
                    if (obj && obj.plan) setPlanJson(obj.plan);
                 }
              }
            } else if (msg.type === 'error') {
              setRationale(`Error: ${msg.error}`);
            }
          } catch (e) {
            // ignore partial lines
          }
        }
      }
      
      // Final pass
      const parts = fullContent.split('### Rationale');
      if (parts.length > 1) {
         setRationale(parts.slice(1).join('### Rationale').trim());
         if (!planJson) {
             const obj = extractFirstJsonObject(parts[0]);
             if (obj && obj.plan) setPlanJson(obj.plan);
         }
      } else {
         // Fallback if no markdown header
         const obj = extractFirstJsonObject(fullContent);
         if (obj && obj.plan) {
            setPlanJson(obj.plan);
            const jsonEnd = fullContent.lastIndexOf('}');
            if (jsonEnd !== -1) setRationale(fullContent.slice(jsonEnd + 1).trim());
         } else {
            setRationale(fullContent);
         }
      }

    } catch (err) {
      if (err.name !== 'AbortError') setRationale(String(err));
    } finally {
      setIsLoading(false);
      abortRef.current = null;
    }
  }

  function cancel() {
    abortRef.current?.abort();
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.3em] text-blue-500 dark:text-blue-400">Race Strategy Simulator</p>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white">Predict the Optimal Plan</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={generateStrategy}
            disabled={isLoading}
            className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 px-5 py-2 text-sm font-semibold text-white shadow hover:from-blue-600 hover:to-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isLoading ? 'Generating…' : 'Generate Strategy'}
          </button>
          {isLoading && (
            <button
              type="button"
              onClick={cancel}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
          )}
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.1fr,1.6fr]">
        <form className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:bg-zinc-900 dark:border-zinc-700 transition-all" onSubmit={(e) => { e.preventDefault(); generateStrategy(); }}>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Race Parameters</h2>
          <div className="space-y-4 text-sm text-slate-600 dark:text-zinc-300">
            <label className="block">
              <span className="text-slate-500 font-medium dark:text-zinc-400">Track</span>
              <select
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all dark:bg-black dark:border-zinc-700 dark:text-zinc-200 dark:focus:ring-blue-500/20"
              >
                {TRACKS.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-slate-500 font-medium dark:text-zinc-400">Race Type</span>
              <select
                value={raceType}
                onChange={(e) => setRaceType(e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all dark:bg-black dark:border-zinc-700 dark:text-zinc-200 dark:focus:ring-blue-500/20"
              >
                <option value="laps">Laps</option>
                <option value="time">Time</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="text-slate-500 font-medium dark:text-zinc-400">Fuel per lap ({units === 'imperial' ? 'gal' : 'L'})</span>
                <input type="number" step="0.1" min="0.5" max="10" value={fuelPerLap} onChange={(e) => setFuelPerLap(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all dark:bg-black dark:border-zinc-700 dark:text-zinc-200 dark:focus:ring-blue-500/20" />
              </label>
              <label className="block">
                <span className="text-slate-500 font-medium dark:text-zinc-400">Tank size ({units === 'imperial' ? 'gal' : 'L'})</span>
                <input type="number" step="1" min="20" max="150" value={tankSize} onChange={(e) => setTankSize(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all dark:bg-black dark:border-zinc-700 dark:text-zinc-200 dark:focus:ring-blue-500/20" />
              </label>
              <label className="block">
                <span className="text-slate-500 font-medium dark:text-zinc-400">Pit loss (s)</span>
                <input type="number" step="0.1" min="5" max="60" value={pitLossSeconds} onChange={(e) => setPitLossSeconds(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all dark:bg-black dark:border-zinc-700 dark:text-zinc-200 dark:focus:ring-blue-500/20" />
              </label>
            </div>

            <fieldset className="mt-2">
              <legend className="text-slate-500 font-medium dark:text-zinc-400">Tire options</legend>
              <div className="mt-2 flex flex-wrap gap-3">
                {tireToggles.map((t) => (
                  <label key={t.name} className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input type="checkbox" checked={t.checked} onChange={() => toggleTire(t.name)} className="h-4 w-4 rounded border-blue-300 text-blue-500 focus:ring-blue-200 dark:bg-black dark:border-zinc-600 dark:focus:ring-blue-500/20" />
                    <span className="dark:text-zinc-300">{t.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="block">
              <span className="text-slate-500 font-medium dark:text-zinc-400">Scenario (optional)</span>
              <textarea 
                value={scenario} 
                onChange={(e) => setScenario(e.target.value)} 
                rows={3} 
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all resize-none dark:bg-black dark:border-zinc-700 dark:text-zinc-200 dark:focus:ring-blue-500/20"
                placeholder="E.g. Late safety car expected..."
              />
            </label>
          </div>
        </form>

        <div className="space-y-6">
          {/* Strategy Visualization */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm min-h-[200px] dark:bg-zinc-900 dark:border-zinc-700 transition-all">
            <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-500 mb-4 dark:text-blue-400">Recommended Strategy</h3>
            
            {planJson ? (
              <div className="space-y-6">
                {/* Stints */}
                <div className="space-y-3">
                  {planJson.stints?.map((stint, idx) => (
                    <div key={idx} className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-3 transition-all hover:border-slate-200 hover:shadow-sm dark:bg-black dark:border-zinc-700 dark:hover:border-zinc-600">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white font-bold text-slate-400 shadow-sm text-sm dark:bg-zinc-800 dark:text-zinc-500">
                        {stint.stint}
                      </div>
                      <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="block text-xs text-slate-400 uppercase tracking-wider dark:text-zinc-500">Laps</span>
                          <span className="font-semibold text-slate-700 dark:text-zinc-200">{stint.start} - {stint.end}</span>
                        </div>
                        <div>
                          <span className="block text-xs text-slate-400 uppercase tracking-wider dark:text-zinc-500">Tire</span>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getTireColor(stint.compound)}`}>
                            {stint.compound}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-slate-400 uppercase tracking-wider dark:text-zinc-500">Fuel</span>
                          <span className="font-medium text-slate-600 dark:text-zinc-300">
                            {stint.refuelLiters > 0 
                              ? `+${units === 'imperial' ? (stint.refuelLiters / 3.78541).toFixed(1) : stint.refuelLiters}${units === 'imperial' ? 'gal' : 'L'}` 
                              : '-'}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-slate-400 uppercase tracking-wider dark:text-zinc-500">Pace</span>
                          <span className="font-medium text-slate-600 dark:text-zinc-300">{stint.targetPace}s</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pits */}
                {planJson.pits?.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 dark:text-zinc-500">Pit Stops</h4>
                    <div className="space-y-2">
                      {planJson.pits.map((pit, idx) => (
                        <div key={idx} className="flex gap-3 text-sm text-slate-600 dark:text-zinc-300">
                          <span className="font-mono font-semibold text-slate-900 w-16 shrink-0 dark:text-white">Lap {pit.lapOrTime}</span>
                          <div className="flex-1">
                            <span className="font-medium text-slate-800 dark:text-zinc-200">{pit.action}</span>
                            {pit.notes && <span className="ml-2 text-slate-500 italic dark:text-zinc-400">— {pit.notes}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-slate-400 dark:text-zinc-500">
                {isLoading ? (
                  <>
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-blue-500 mb-3 dark:border-zinc-700 dark:border-t-blue-500"></div>
                    <p className="text-sm animate-pulse">Analyzing telemetry & generating plan...</p>
                  </>
                ) : (
                  <p className="text-sm">Configure parameters and click Generate to see the AI strategy.</p>
                )}
              </div>
            )}
          </div>

          {/* Rationale */}
          {(rationale || isLoading) && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:bg-zinc-900 dark:border-zinc-700 transition-all">
              <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-500 mb-3 dark:text-blue-400">AI Analysis</h3>
              <div className="prose prose-sm prose-slate max-w-none text-slate-600 leading-relaxed dark:text-zinc-300">
                {rationale ? (
                  rationale.split('\n').map((line, i) => <p key={i} className="min-h-[1em]">{line}</p>)
                ) : (
                  <p className="text-slate-400 italic dark:text-zinc-500">Waiting for analysis...</p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
