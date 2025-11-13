# RaceIQ Backend

FastAPI service providing telemetry analytics, driver insights, and predictive strategy endpoints for the RaceIQ platform.

## Setup

1. Create and activate a virtual environment (recommended):
   ```bash
   python -m venv .venv
   .\.venv\Scripts\activate  # Windows
   source .venv/bin/activate   # macOS / Linux
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Running the API

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- REST endpoints will be available at `http://localhost:8000/api/...`.
- WebSocket telemetry stream lives at `ws://localhost:8000/ws/telemetry`.

## Environment Variables

Create a `.env` file in the `backend/` folder to store configuration such as data locations or model paths. Example:

```ini
DATA_SOURCE=barber.csv
```

Load values with `python-dotenv` inside your modules as needed.

## Project Structure

- `app/main.py` – FastAPI app factory, CORS setup, router registration, telemetry WebSocket stub.
- `app/routers/` – Modular API routers (`analysis`, `prediction`, `driver`).
- `app/data_loader.py` – CSV loading and lap-time summarization utilities.
- `data/` – Drop cleaned telemetry CSV exports here (e.g., `barber.csv`).

## Frontend Integration

The frontend expects the following routes:

- `GET /api/analysis/summary` – Returns telemetry snapshot, lap times, and driver comparison arrays.
- `GET /api/prediction/strategy` – Provides pit strategy recommendation.
- `GET /api/driver/standings` – Delivers series standings.
- `WS /ws/telemetry` – Pushes real-time telemetry updates with messages like:
  ```json
  {"type":"telemetry:update","payload":{"speed":211.8,"throttle":0.82}}
  ```
  ```json
  {"type":"lap:update","payload":{"lap":7,"time":67.321,"sectorDelta":-0.15}}
  ```

Replace the placeholder responses with real analytics by wiring pandas pipelines and ML models per the project roadmap.

## Data Ingestion Plan

1. **Source Curated CSVs** – Place per-track telemetry exports inside `backend/data/` (e.g., `barber.csv`, `sebring.csv`).
2. **Schema Normalization** – Add a `schemas.py` module that defines required columns (`Lap`, `LapTimeSeconds`, `SectorDelta`, etc.) to validate file integrity.
3. **Loader Utilities** – Extend `app/data_loader.py` with helpers that map raw CSV columns to normalized names, compute aggregates (best lap, average speed), and cache results in-memory for fast reads.
4. **Analysis Service Layer** – Implement `app/services/analysis.py` that orchestrates loaders, returns DTOs consumed by `routers/analysis.py`, and prepares structures expected by the React dashboard.
5. **Real-Time Bridge** – Once historical data is loaded, publish incremental updates to `/ws/telemetry` by watching for new rows or streaming from a message broker (to be defined in infrastructure planning).
6. **Testing** – Create pytest suites covering loader validation, summary aggregation, and router responses using fixture CSV snippets.
