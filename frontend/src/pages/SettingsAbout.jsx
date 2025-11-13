import { useEffect, useState } from 'react';

export default function SettingsAbout() {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') {
      setTheme(saved);
      applyTheme(saved);
    }
  }, []);

  function applyTheme(next) {
    const root = document.documentElement;
    if (next === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', next);
  }

  function handleSetTheme(next) {
    setTheme(next);
    applyTheme(next);
  }

  function handleReset() {
    try {
      const preservedKeys = new Set([]);
      const keys = Object.keys(localStorage);
      for (const key of keys) {
        if (!preservedKeys.has(key)) {
          localStorage.removeItem(key);
        }
      }
      // Re-apply default theme
      setTheme('light');
      applyTheme('light');
    } catch {}
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-medium uppercase tracking-[0.3em] text-blue-500">Settings & About</p>
        <h1 className="text-3xl font-semibold text-slate-900">Configure RaceIQ</h1>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.2fr,1.6fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)]">
            <h2 className="text-lg font-semibold text-slate-900">Theme</h2>
            <p className="mt-2 text-sm text-slate-500">Switch between light and dark modes.</p>
            <div className="mt-4 flex gap-3 text-sm font-medium">
              {['light', 'dark'].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleSetTheme(option)}
                  className={`rounded-xl px-4 py-2 transition ${
                    theme === option
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow'
                      : 'border border-slate-200 bg-white text-slate-500 hover:border-blue-200 hover:text-blue-600'
                  }`}
                >
                  {option === 'light' ? 'Light' : 'Dark'}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)]">
            <h2 className="text-lg font-semibold text-slate-900">Reset Application</h2>
            <p className="mt-2 text-sm text-slate-500">
              Clear cached telemetry data and restore default preferences.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-500 transition hover:bg-red-50"
            >
              Reset App Data
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)]">
            <h2 className="text-lg font-semibold text-slate-900">About RaceIQ</h2>
            <p className="mt-2 text-sm text-slate-500">
              Built for the Toyota GR Hackathon, RaceIQ delivers high-frequency telemetry analytics, predictive race
              strategy, and rich visualization tools to elevate driver performance.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)]">
            <h2 className="text-lg font-semibold text-slate-900">Credits</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {['Telemetry Lead — You', 'Visualization — Team Member', 'Backend — Collaborator'].map((credit) => (
                <li key={credit} className="flex items-start gap-2">
                  <span className="mt-1 inline-block h-2 w-2 rounded-full bg-blue-500" />
                  <span>{credit}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
