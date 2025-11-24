
import sys
sys.path.insert(0, 'c:/Users/user/Desktop/race/backend')
import pandas as pd
from app.services.data_loader import load_csv, _find_column, LAP_TIME_COLUMN_ALIASES

print("Loading Barber data...")
try:
    # Load directly to check load_csv logic
    df = load_csv('c:/Users/user/Desktop/race/barber-motorsports-park/barber/R1_barber_lap_time.csv')
    print(f"Loaded {len(df)} rows")
    
    print(f"Timestamp type: {df['timestamp'].dtype}")
    print("First 5 timestamps:")
    print(df['timestamp'].head(5))

    if 'lap_time' in df.columns:
        print("lap_time column EXISTS")
        print("First 10 lap_times:")
        print(df['lap_time'].head(10))
        print(f"NaN count: {df['lap_time'].isna().sum()}")
        print(f"Valid count: {df['lap_time'].notna().sum()}")
    else:
        print("lap_time column MISSING")
        
    # Check what column _find_column picks
    col = _find_column(df, LAP_TIME_COLUMN_ALIASES)
    print(f"Selected time column: {col}")
    
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()
