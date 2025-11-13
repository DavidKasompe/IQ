import { TRACKS } from '../../config/tracks.js';
import { useTrack } from '../../context/TrackContext.jsx';

export default function TrackSwitcher({ className = '' }) {
  const { trackId, setTrackId } = useTrack();

  return (
    <label className={`inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-slate-400 ${className}`}>
      <span>Track</span>
      <select
        value={trackId}
        onChange={(event) => setTrackId(event.target.value)}
        className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-medium text-blue-600 outline-none transition hover:border-blue-300 focus:border-blue-400"
      >
        {TRACKS.map((track) => (
          <option key={track.id} value={track.id} className="bg-white text-blue-600">
            {track.name}
          </option>
        ))}
      </select>
    </label>
  );
}
