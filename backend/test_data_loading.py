import sys
import os
from pathlib import Path

# Add the app directory to the path
sys.path.append(str(Path(__file__).parent))

from app.services.analysis import load_lap_data, summarize_lap_times

# Test loading barber data
track_id = "barber"
print(f"Testing data loading for track: {track_id}")

# Load the data
df = load_lap_data(track_id)
print(f"Loaded data shape: {df.shape if df is not None else 'None'}")
if df is not None:
    print("Columns:", df.columns.tolist())
    print("\nFirst row:")
    print(df.iloc[0].to_dict())

    # Test summarization
    print("\nTesting lap time summarization:")
    lap_summary = summarize_lap_times(df)
    print(f"Got {len(lap_summary)} lap summaries")
    if lap_summary:
        print("First lap summary:", lap_summary[0])
