import sys
import os
import pandas as pd
from pathlib import Path

# Add app directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.data_loader import load_csv

def debug_load():
    # Path to Barber file
    file_path = "c:/Users/user/Desktop/race/barber-motorsports-park/barber/R1_barber_telemetry_data.csv"
    
    print(f"Loading {file_path}...")
    try:
        df = load_csv(file_path)
        print("✅ Load successful")
        print(f"Columns: {df.columns.tolist()}")
        print(f"Shape: {df.shape}")
        
        if 'lat' in df.columns:
            print("✅ 'lat' column found")
            print(df[['lat', 'lon']].head())
        else:
            print("❌ 'lat' column NOT found")
            
        if 'VBOX_Lat_Min' in df.columns:
            print("✅ 'VBOX_Lat_Min' found")
            print(df[['VBOX_Lat_Min', 'VBOX_Long_Minutes']].head())
        else:
            print("❌ 'VBOX_Lat_Min' NOT found")
            
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    debug_load()
