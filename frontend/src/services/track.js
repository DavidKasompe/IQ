import api from './api.js';

export async function fetchTrackSummary(trackId) {
  const response = await api.get('/analysis/summary', {
    params: trackId ? { track: trackId } : undefined
  });
  return response.data;
}

export async function fetchTrackList() {
  const response = await api.get('/tracks');
  return response.data;
}
