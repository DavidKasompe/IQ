import asyncio
import pandas as pd
from app.api.v1.endpoints.driver import driver_overlay, _resolve_dataframe
from app.services.data_loader import THROTTLE_COLUMNS, BRAKE_COLUMNS

async def test():
    print("Testing driver_overlay...")
    print(f"THROTTLE_COLUMNS: {THROTTLE_COLUMNS}")
    print(f"BRAKE_COLUMNS: {BRAKE_COLUMNS}")

    # Load dataframe directly to check columns
    df = _resolve_dataframe("barber")
    if df.empty:
        print("Dataframe is empty!")
        return

    print(f"Dataframe columns: {list(df.columns)}")
    
    # Check if 'aps' and 'pbrake_f' are present
    print(f"Has 'aps'? {'aps' in df.columns}")
    print(f"Has 'pbrake_f'? {'pbrake_f' in df.columns}")
    
    # Check unique drivers
    if 'Driver' in df.columns:
        print(f"Drivers: {df['Driver'].unique()[:5]}")
    else:
        print("No 'Driver' column found")

    # Get actual driver names
    drivers = df['Driver'].unique()
    driver_a = drivers[0] if len(drivers) > 0 else None
    driver_b = drivers[1] if len(drivers) > 1 else None
    
    print(f"Testing with Driver A: {driver_a}, Driver B: {driver_b}")

    # Try to get overlay for these drivers
    # We MUST pass None or strings explicitly to avoid the Query default object issue in direct calls
    result = await driver_overlay(driverA=driver_a, driverB=driver_b, track="barber", length=20)
    
    print(f"Overlay Result Keys: {result.keys()}")
    print(f"Driver A: {result['driverA']}")
    print(f"Driver B: {result['driverB']}")
    
    # Check if data is populated
    print(f"Speed A samples: {len(result['speed']['a'])}")
    print(f"Throttle A samples: {len(result['throttle']['a'])}")
    print(f"Brake A samples: {len(result['brake']['a'])}")
    
    if len(result['speed']['a']) > 0:
        print(f"Sample Speed A: {result['speed']['a'][:5]}")
        print(f"Sample Throttle A: {result['throttle']['a'][:5]}")

if __name__ == "__main__":
    asyncio.run(test())
