import { createContext, useContext, useMemo, useState } from 'react';
import { TRACKS, getTrackById } from '../config/tracks.js';

const TrackContext = createContext(undefined);

export function TrackProvider({ children }) {
  const [trackId, setTrackId] = useState(TRACKS[0].id);

  const value = useMemo(() => {
    const track = getTrackById(trackId);
    return {
      trackId,
      setTrackId,
      track
    };
  }, [trackId]);

  return <TrackContext.Provider value={value}>{children}</TrackContext.Provider>;
}

export function useTrack() {
  const context = useContext(TrackContext);
  if (!context) {
    throw new Error('useTrack must be used within a TrackProvider');
  }
  return context;
}
