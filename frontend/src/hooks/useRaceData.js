import { useEffect, useMemo, useRef, useState } from 'react';
import {
  telemetrySnapshot as fallbackTelemetry,
  lapTimes as fallbackLapTimes,
  driverComparisons as fallbackDriverComparisons
} from '../data/mockData.js';
import { useTrack } from '../context/TrackContext.jsx';
import { fetchTrackSummary } from '../services/track.js';
import { HTTP_BASE_URL } from '../services/api.js';

const EXPLICIT_WS_URL = import.meta.env.VITE_WS_URL;
const DEFAULT_WS_BASE = 'ws://localhost:8000';

function resolveWsBase(explicitUrl, httpBase) {
  if (explicitUrl) {
    return explicitUrl.replace(/\/$/, '');
  }

  try {
    const parsed = new URL(httpBase ?? '');
    parsed.protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    return parsed.origin;
  } catch (err) {
    return DEFAULT_WS_BASE;
  }
}

export function useRaceData() {
  const { trackId } = useTrack();
  const [telemetry, setTelemetry] = useState(fallbackTelemetry);
  const [laps, setLaps] = useState(fallbackLapTimes);
  const [drivers, setDrivers] = useState(fallbackDriverComparisons);
  const [summaryTrack, setSummaryTrack] = useState(null);
  const [source, setSource] = useState(null);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [socketStatus, setSocketStatus] = useState('disconnected');
  const [history, setHistory] = useState([]);
  const socketRef = useRef(null);
  const historyRef = useRef([]);

  const wsBase = useMemo(() => resolveWsBase(EXPLICIT_WS_URL, HTTP_BASE_URL), []);

  const pushSample = useMemo(() => {
    const MAX_POINTS = 180;

    const num = (value) => {
      if (value === null || value === undefined) {
        return null;
      }
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : null;
    };

    const getFromKeys = (payload, keys) => {
      for (const key of keys) {
        if (key in payload) {
          const result = num(payload[key]);
          if (result !== null) {
            return result;
          }
        }
      }
      return null;
    };

    return (payload) => {
      if (!payload || typeof payload !== 'object') {
        return;
      }

      const sample = {
        timestamp: payload.timestamp ? Date.parse(payload.timestamp) || Date.now() : Date.now(),
        speed: getFromKeys(payload, ['speed', 'Speed', 'speedKph', 'SpeedKPH', 'speed_kph']),
        distance: getFromKeys(payload, ['distance', 'Distance', 'distance_m', 'odometer']),
        throttle: getFromKeys(payload, ['throttle', 'Throttle', 'throttle_pct', 'ath']),
        brake: getFromKeys(payload, ['brake', 'Brake', 'brakePressure', 'pbrake_f']),
        accX: getFromKeys(payload, ['accX', 'accx', 'accx_can']),
        accY: getFromKeys(payload, ['accY', 'accy', 'accy_can']),
        steering: getFromKeys(payload, ['steering', 'steeringAngle', 'Steering_Angle']),
        gear: getFromKeys(payload, ['gear', 'Gear']),
        // GPS for live map
        lat: getFromKeys(payload, ['lat', 'latitude', 'Latitude', 'gps_lat']),
        lon: getFromKeys(payload, ['lon', 'lng', 'longitude', 'Longitude', 'gps_lon']),
        heading: getFromKeys(payload, ['heading', 'bearing', 'Bearing'])
      };

      historyRef.current = [...historyRef.current.slice(-MAX_POINTS + 1), sample];
      setHistory(historyRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setStatus('loading');
      setError(null);
      setTelemetry(fallbackTelemetry);
      setLaps(fallbackLapTimes);
      setDrivers(fallbackDriverComparisons);

      try {
        const payload = await fetchTrackSummary(trackId);
        if (cancelled) {
          return;
        }

        if (payload?.telemetry) {
          setTelemetry((current) => ({ ...current, ...payload.telemetry }));
          pushSample(payload.telemetry);
        }
        if (Array.isArray(payload?.lapTimes) && payload.lapTimes.length) {
          setLaps(payload.lapTimes);
        }
        if (Array.isArray(payload?.driverComparisons) && payload.driverComparisons.length) {
          setDrivers(payload.driverComparisons);
        }
        if (payload?.track) {
          setSummaryTrack(payload.track);
        } else {
          setSummaryTrack(null);
        }
        if (payload?.source) {
          setSource(payload.source);
        }

        setLastUpdated(new Date().toISOString());
        setStatus('ready');
      } catch (err) {
        if (!cancelled) {
          setError(err);
          setStatus('error');
        }
      }
    }

    // Reset history when track changes
    historyRef.current = [];
    setHistory([]);
    bootstrap();

    return () => {
      cancelled = true;
    };
  }, [trackId]);

  useEffect(() => {
    let socket;
    try {
      const trackQuery = trackId ? `?track=${encodeURIComponent(trackId)}` : '';
      setSocketStatus('connecting');
      socket = new WebSocket(`${wsBase}/ws/telemetry${trackQuery}`);
    } catch (err) {
      setSocketStatus('error');
      setError((prev) => prev ?? err);
      return undefined;
    }

    socketRef.current = socket;

    const handleOpen = () => {
      // Clear history on fresh connection to prevent long cross-map segments
      historyRef.current = [];
      setHistory([]);
      setSocketStatus('connected');
    };
    const handleClose = () => setSocketStatus('disconnected');
    const handleError = () => {
      setSocketStatus('error');
      setError((prev) => prev ?? new Error('Telemetry connection interrupted'));
    };
    const handleMessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'telemetry:update') {
          setTelemetry((current) => ({ ...current, ...data.payload }));
          pushSample(data.payload);
        }
        if (data.type === 'lap:update' && data.payload) {
          setLaps((current) => [...current.slice(-49), data.payload]);
        }
        if (data.type === 'driver:update' && data.payload) {
          setDrivers((current) => {
            const existingIndex = current.findIndex((driver) => driver.name === data.payload.name);
            if (existingIndex >= 0) {
              const clone = [...current];
              clone[existingIndex] = { ...clone[existingIndex], ...data.payload };
              return clone;
            }
            return [...current, data.payload];
          });
        }
        setLastUpdated(new Date().toISOString());
      } catch (err) {
        console.warn('Unable to parse telemetry message', err);
      }
    };

    socket.addEventListener('open', handleOpen);
    socket.addEventListener('close', handleClose);
    socket.addEventListener('error', handleError);
    socket.addEventListener('message', handleMessage);

    return () => {
      socket.removeEventListener('open', handleOpen);
      socket.removeEventListener('close', handleClose);
      socket.removeEventListener('error', handleError);
      socket.removeEventListener('message', handleMessage);
      socket.close();
    };
  }, [wsBase, trackId]);

  return {
    telemetry,
    laps,
    drivers,
    summaryTrack,
    source,
    status,
    error,
    lastUpdated,
    socketStatus,
    history
  };
}
