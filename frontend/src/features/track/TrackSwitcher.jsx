import { TRACKS } from "../../config/tracks.js";
import { useTrack } from "../../context/TrackContext.jsx";
import { useNavigate } from "react-router-dom";

export default function TrackSwitcher({
  className = "",
  navigateOnSelect = true,
}) {
  const { trackId, setTrackId } = useTrack();
  const navigate = useNavigate();

  return (
    <label
      className={`inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-slate-400 dark:text-zinc-500 ${className}`}
    >
      <span>Track</span>
      <select
        value={trackId}
        onChange={(event) => {
          const value = event.target.value;
          setTrackId(value);
          if (navigateOnSelect) {
            navigate(`/tracks/${value}`);
          }
        }}
        className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-medium text-blue-600 outline-none transition hover:border-blue-300 focus:border-blue-400 dark:bg-zinc-900 dark:border-zinc-700 dark:text-blue-400 dark:hover:border-blue-500"
      >
        {TRACKS.map((track) => (
          <option
            key={track.id}
            value={track.id}
            className="bg-white text-blue-600 dark:bg-zinc-900 dark:text-blue-400"
          >
            {track.name}
          </option>
        ))}
      </select>
    </label>
  );
}
