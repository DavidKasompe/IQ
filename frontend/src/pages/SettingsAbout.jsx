import { useEffect, useState } from 'react';
import { TRACKS } from '../config/tracks.js';

export default function SettingsAbout() {
  const [theme, setTheme] = useState('light');
  const [defaultTrack, setDefaultTrack] = useState(TRACKS[0]?.id || 'barber');
  const [unitSystem, setUnitSystem] = useState('metric'); // 'metric' or 'imperial'

  const isDark = theme === 'dark';

  useEffect(() => {
    // Load saved preferences
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      setTheme(savedTheme);
      applyTheme(savedTheme);
    }

    const savedTrack = localStorage.getItem('defaultTrack');
    if (savedTrack && TRACKS.some(t => t.id === savedTrack)) {
      setDefaultTrack(savedTrack);
    }

    const savedUnits = localStorage.getItem('units');
    if (savedUnits === 'metric' || savedUnits === 'imperial') {
      setUnitSystem(savedUnits);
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

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    applyTheme(next);
  }

  function handleSetDefaultTrack(trackId) {
    setDefaultTrack(trackId);
    localStorage.setItem('defaultTrack', trackId);
  }

  function handleSetUnits(next) {
    setUnitSystem(next);
    localStorage.setItem('units', next);
  }

  function handleReset() {
    if (!confirm('Are you sure you want to reset all settings and clear data? This cannot be undone.')) {
      return;
    }
    try {
      localStorage.clear();
      // Re-apply defaults
      setTheme('light');
      applyTheme('light');
      setDefaultTrack(TRACKS[0]?.id || 'barber');
      setUnitSystem('metric');
      window.location.reload(); // Reload to ensure all components reset
    } catch {}
  }

  // Renamed TRACKS to tracks for consistency with the provided diff
  const tracks = TRACKS;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Settings & About</h1>
        <p className="mt-2 text-slate-600 dark:text-zinc-400">
          Manage your application preferences and learn more about RaceIQ.
        </p>
      </div>

      <div className="space-y-8">
        {/* General Settings */}
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 transition-colors">
          <div className="mb-6 flex items-center gap-3 border-b border-blue-50 pb-4 dark:border-zinc-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-zinc-800 dark:text-blue-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">General Settings</h2>
              <p className="text-sm text-slate-500 dark:text-zinc-400">Configure your default preferences</p>
            </div>
          </div>
          
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <label htmlFor="default-track" className="block text-sm font-medium text-slate-700 dark:text-zinc-300">
                Default Track
              </label>
              <select
                id="default-track"
                value={defaultTrack}
                onChange={(e) => handleSetDefaultTrack(e.target.value)}
                className="block w-full rounded-lg border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-blue-500 dark:bg-zinc-800 dark:border-zinc-700 dark:text-white dark:focus:border-blue-500"
              >
                {tracks.map((track) => (
                  <option key={track.id} value={track.id}>
                    {track.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 dark:text-zinc-500">
                This track will be selected automatically when you open the application.
              </p>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300">
                Unit System
              </label>
              <div className="flex items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-1.5 dark:bg-zinc-800 dark:border-zinc-700">
                <button
                  onClick={() => handleSetUnits('metric')}
                  className={`flex-1 rounded-md px-4 py-1.5 text-sm font-medium transition-all ${
                    unitSystem === 'metric'
                      ? 'bg-white text-blue-600 shadow-sm dark:bg-zinc-700 dark:text-blue-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  Metric (km/L)
                </button>
                <button
                  onClick={() => handleSetUnits('imperial')}
                  className={`flex-1 rounded-md px-4 py-1.5 text-sm font-medium transition-all ${
                    unitSystem === 'imperial'
                      ? 'bg-white text-blue-600 shadow-sm dark:bg-zinc-700 dark:text-blue-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  Imperial (mi/gal)
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-500">
                Choose your preferred measurement units for speed and fuel.
              </p>
            </div>
          </div>
        </section>

        {/* Appearance */}
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 transition-colors">
          <div className="mb-6 flex items-center gap-3 border-b border-blue-50 pb-4 dark:border-zinc-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-50 text-purple-600 dark:bg-zinc-800 dark:text-purple-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Appearance</h2>
              <p className="text-sm text-slate-500 dark:text-zinc-400">Customize the look and feel</p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-slate-900 dark:text-white">Dark Mode</h3>
              <p className="text-sm text-slate-500 dark:text-zinc-400">Switch between light and dark themes</p>
            </div>
            <button
              onClick={toggleTheme}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-900 ${
                isDark ? 'bg-blue-600' : 'bg-slate-200 dark:bg-zinc-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  isDark ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Danger Zone */}
        <section className="rounded-2xl border border-red-100 bg-red-50/30 p-6 dark:border-red-900/30 dark:bg-red-900/10 transition-colors">
          <div className="mb-6 flex items-center gap-3 border-b border-red-100 pb-4 dark:border-red-900/30">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-red-900 dark:text-red-400">Danger Zone</h2>
              <p className="text-sm text-red-600/80 dark:text-red-400/80">Irreversible actions</p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-red-900 dark:text-red-400">Reset Application Data</h3>
              <p className="text-sm text-red-600/80 dark:text-red-400/80">
                Clear all local storage data, including settings and cached files.
              </p>
            </div>
            <button
              onClick={handleReset}
              className="rounded-lg bg-white border border-red-200 px-4 py-2 text-sm font-medium text-red-600 shadow-sm hover:bg-red-50 hover:border-red-300 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/30 dark:focus:ring-offset-zinc-900 transition-all"
            >
              Reset Data
            </button>
          </div>
        </section>

        {/* About Section */}
        {/* About Section */}
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 transition-colors">
          <div className="mb-6 flex items-center gap-3 border-b border-blue-50 pb-4 dark:border-zinc-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-zinc-800 dark:text-indigo-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">About RaceIQ</h2>
              <p className="text-sm text-slate-500 dark:text-zinc-400">Version 1.0.0</p>
            </div>
          </div>

          <div className="prose prose-slate max-w-none dark:prose-invert">
            <p className="text-slate-600 dark:text-zinc-400">
              RaceIQ is an advanced motorsports analytics platform designed to help drivers and engineers
              optimize performance through data-driven insights.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-4 dark:bg-zinc-800">
                <h4 className="font-medium text-slate-900 dark:text-white">Telemetry Analysis</h4>
                <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
                  Visualize speed, throttle, and brake traces to identify improvement areas.
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4 dark:bg-zinc-800">
                <h4 className="font-medium text-slate-900 dark:text-white">AI Strategy</h4>
                <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
                  Generate optimal race strategies using advanced LLM technology.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Credits */}
        <div className="text-center text-sm text-slate-400 dark:text-zinc-600">
          <p>Built with React, FastAPI, and Tailwind CSS.</p>
        </div>
      </div>
    </div>
  );
}
