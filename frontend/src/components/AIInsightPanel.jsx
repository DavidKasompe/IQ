import { useState, useRef, useEffect } from 'react';
import { useTrack } from '../context/TrackContext';
import ReactMarkdown from 'react-markdown';

export default function AIInsightPanel({ telemetry, lapData }) {
  const { trackId } = useTrack();
  const [insight, setInsight] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');

  const abortControllerRef = useRef(null);

  async function handleAnalyze() {
    setLoading(true);
    setError(null);
    setInsight('');
    
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('http://localhost:8000/api/v1/analysis/telemetry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          track: trackId,
          lap_time: lapData?.time,
          sector_times: lapData?.sectors,
          telemetry_snapshot: telemetry,
          query: query || undefined
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);
            if (data.type === 'message') {
              setInsight(prev => prev + data.chunk);
            } else if (data.type === 'error') {
              throw new Error(data.message);
            }
          } catch (e) {
            console.warn('Failed to parse chunk:', line);
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message);
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-colors">
      <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-purple-500 animate-pulse" />
          <h3 className="font-semibold text-slate-900 dark:text-white">AI Race Engineer</h3>
        </div>
        {loading && <span className="text-xs text-slate-500 dark:text-zinc-400">Analyzing...</span>}
      </div>

      <div className="overflow-y-auto p-4 space-y-4 h-[400px]">
        {error ? (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
            {error}
          </div>
        ) : insight ? (
          <div className="prose prose-sm prose-slate dark:prose-invert max-w-none">
            <ReactMarkdown>{insight}</ReactMarkdown>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 dark:text-zinc-500 space-y-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <p className="text-sm">Ready to analyze your telemetry data.</p>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-100 dark:border-zinc-800 space-y-3">
        <input
          type="text"
          placeholder="Ask a specific question (optional)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-purple-500 focus:ring-purple-500 dark:bg-zinc-800 dark:border-zinc-700 dark:text-white dark:placeholder-zinc-500"
          onKeyDown={(e) => e.key === 'Enter' && !loading && handleAnalyze()}
        />
        <button
          onClick={handleAnalyze}
          disabled={loading}
          className="w-full rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Analyzing Data...' : 'Generate Insights'}
        </button>
      </div>
    </div>
  );
}
