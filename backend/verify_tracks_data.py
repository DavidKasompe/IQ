import sys
import os
from pathlib import Path

# Add app directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.analysis import build_summary

def verify_track(track_id):
    print(f"Verifying {track_id}...")
    try:
        summary = build_summary(track_id)
        
        # Check if we got real data or fallback
        # Real data usually has a source path that is absolute or specific
        # Fallback summary has source="Default Dataset" or similar
        
        print(f"   Source: {summary.source}")
        
        if summary.source == "Default Dataset" and track_id != "barber": # Barber might be default
             print(f"❌ Loaded default dataset instead of {track_id}")
             return False
             
        if not summary.telemetry:
             print(f"❌ No telemetry data in summary for {track_id}")
             return False
             
        print(f"✅ Successfully loaded data for {track_id}")
        return True
        
    except Exception as e:
        print(f"❌ Error loading {track_id}: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

def main():
    tracks_to_check = ['sebring', 'indianapolis', 'sonoma']
    all_passed = True
    
    for track in tracks_to_check:
        if not verify_track(track):
            all_passed = False
        print("-" * 20)
    
    if all_passed:
        print("\n✅ All tracks verified successfully!")
    else:
        print("\n❌ Some tracks failed verification.")

if __name__ == "__main__":
    main()
