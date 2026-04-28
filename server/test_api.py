import urllib.request
import json

print("Testing /locations endpoint...")
try:
    req = urllib.request.Request('http://localhost:5000/locations')
    with urllib.request.urlopen(req) as response:
        print(f"Status Code: {response.status}")
        data = json.loads(response.read().decode())
        locations = data.get('locations', [])
        print(f"Locations loaded: {len(locations)} locations found. Example: {locations[:3]}")
except Exception as e:
    print(f"Error: {e}")

print("\nTesting /predict endpoint (Valid Request)...")
try:
    payload = json.dumps({
        "sqft": 1000,
        "bath": 2,
        "bhk": 2,
        "location": "1st Phase JP Nagar"
    }).encode('utf-8')
    req = urllib.request.Request('http://localhost:5000/predict', data=payload, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req) as response:
        print(f"Status Code: {response.status}")
        print(f"Response: {json.loads(response.read().decode())}")
except Exception as e:
    print(f"Error: {e}")

print("\nTesting /predict endpoint (Invalid Request)...")
try:
    payload_invalid = json.dumps({
        "sqft": -100,
        "bath": 2,
        "bhk": 2,
        "location": "1st Phase JP Nagar"
    }).encode('utf-8')
    req = urllib.request.Request('http://localhost:5000/predict', data=payload_invalid, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req) as response:
        print(f"Status Code: {response.status}")
        print(f"Response: {json.loads(response.read().decode())}")
except urllib.error.HTTPError as e:
    print(f"Status Code: {e.code}")
    print(f"Response: {json.loads(e.read().decode())}")
except Exception as e:
    print(f"Error: {e}")
