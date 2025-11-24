#!/usr/bin/env python
"""Test script to debug build_summary for barber track"""
import sys
sys.path.insert(0, 'c:/Users/user/Desktop/race/backend')

from app.services.analysis import build_summary

print("=" * 60)
print("Testing build_summary with track_id='barber'")
print("=" * 60)

try:
    result = build_summary(track_id='barber')
    print(f"\nSource: {result.source}")
    print(f"Track: {result.track}")
    print(f"\nNumber of drivers: {len(result.driver_comparisons)}")
    print(f"First 5 drivers:")
    for i, driver in enumerate(result.driver_comparisons[:5], 1):
        print(f"  {i}. {driver['name']} - Best Lap: {driver.get('bestLap', 'N/A')}")
    
    print("\n✓ SUCCESS: build_summary completed")
except Exception as e:
    print(f"\n✗ ERROR: {e}")
    import traceback
    traceback.print_exc()
