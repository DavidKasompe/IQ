import api from './api.js';

export async function fetchDriverComparison({ driverA, driverB, track }) {
  const response = await api.get('/driver/comparison', {
    params: {
      driverA,
      driverB,
      track
    }
  });
  return response.data;
}

export async function fetchDriverOverlay({ driverA, driverB, track, length = 100 }) {
  const response = await api.get('/driver/overlay', {
    params: {
      driverA,
      driverB,
      track,
      length
    }
  });
  return response.data;
}
