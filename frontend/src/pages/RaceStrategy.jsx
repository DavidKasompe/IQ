import { useState } from 'react';

const tireOptions = ['Soft', 'Medium', 'Hard'];

export default function RaceStrategy() {
  const [fuel, setFuel] = useState(40);
  const [lapTarget, setLapTarget] = useState(12);
  const [compound, setCompound] = useState(tireOptions[0]);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.3em] text-blue-500">Race Strategy Simulator</p>
          <h1 className="text-3xl font-semibold text-slate-900">Predict the Optimal Plan</h1>
        </div>
        <button
          type="button"
          className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 px-5 py-2 text-sm font-semibold text-white shadow"
        >
          Generate Strategy
        </button>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.1fr,1.6fr]">
        <form className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)]">
          <h2 className="text-lg font-semibold text-slate-900">Inputs</h2>
          <div className="space-y-4 text-sm text-slate-600">
            <label className="block">
              <span className="text-slate-500">Fuel Level (L)</span>
              <input
                type="number"
                min="10"
                max="120"
                value={fuel}
                onChange={(event) => setFuel(Number(event.target.value))}
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-700"
              />
            </label>
            <label className="block">
              <span className="text-slate-500">Lap Target</span>
              <input
                type="number"
                min="1"
                max="60"
                value={lapTarget}
                onChange={(event) => setLapTarget(Number(event.target.value))}
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-700"
              />
            </label>
            <label className="block">
              <span className="text-slate-500">Tire Compound</span>
              <select
                value={compound}
                onChange={(event) => setCompound(event.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700"
              >
                {tireOptions.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          </div>
        </form>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)]">
            <h2 className="text-lg font-semibold text-slate-900">Recommendations</h2>
            <p className="mt-2 text-sm text-slate-500">
              Results will appear here after generating a strategy. Use this area to show pit window predictions, stint
              plans, and projected lap times.
            </p>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {[
                'Pit Stop 1: Lap 14 — +22L fuel, switch to Mediums',
                'Pit Stop 2: Lap 28 — +18L fuel, switch to Hards',
                'Predicted Final Lap Time: 1:47.320'
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1 inline-block h-2 w-2 rounded-full bg-blue-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)]">
            <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-500">Tire Wear Projection</h3>
            <div className="mt-4 h-48 rounded-xl border border-dashed border-blue-200 bg-slate-50" />
            <p className="mt-3 text-sm text-slate-500">
              Placeholder chart for tire wear trends vs lap count.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
