# RaceIQ Frontend

RaceIQs frontend delivers a dark, data-focused telemetry dashboard built with React, Vite, TailwindCSS, and Chart.js.

## Getting Started

1. Install dependencies from the project root (`frontend` directory):
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
   Vite will display the local host/port (defaults to `http://localhost:5173`).

## Environment Configuration

The app automatically falls back to local development URLs, but you can override them by creating a `.env` file in the `frontend` directory:

```ini
VITE_API_BASE_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
```

- `VITE_API_BASE_URL` points to the FastAPI backend for REST requests.
- `VITE_WS_URL` points to the WebSocket endpoint streaming live telemetry.

## Data Flow

- `src/hooks/useRaceData.js` bootstraps data by fetching `/api/analysis/summary` and opening a WebSocket at `/ws/telemetry`.
- Until backend endpoints respond, the UI displays mock data located in `src/data/mockData.js`.
- WebSocket messages should use the following schema:
  - `{"type":"telemetry:update","payload":{...}}`
  - `{"type":"lap:update","payload":{ lap, time, sectorDelta }}`
  - `{"type":"driver:update","payload":{ name, role, bestLap, avgSpeed }}`

### Track Maps

- Export each track PDF to a PNG (or SVG) and drop it in `public/maps` named after the track ID (e.g., `barber.png`, `cota.png`).
- The `TRACKS` config in `src/config/tracks.js` already points to these files; simply overwriting the placeholders is enough.
- If no asset exists, the UI falls back to the abstract SVG visualization with a reminder message.

## Available Scripts

- `npm run dev`  start the Vite dev server.
- `npm run build`  create a production build in `dist/`.
- `npm run preview`  preview the production build locally.
- `npm run lint`  run ESLint on source files.

## Styling & Components

- TailwindCSS theme is customized in `tailwind.config.js` for monochrome surfaces with cyan accents.
- Reusable widgets (metrics, hero, map, etc.) live in `src/components` and `src/sections`.
- Chart.js configuration is centralized in `src/lib/chart.js` for consistent theming.

## Next Steps

1. Implement the FastAPI endpoints (`/api/analysis/summary`, WebSocket `/ws/telemetry`).
2. Replace mock CSV loaders with real data pipelines from the backend.
3. Extend the analytics pages (e.g., dedicated `Analysis` and `Insights` routes) with live charts and strategy overlays.
