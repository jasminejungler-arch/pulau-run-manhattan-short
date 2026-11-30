"""List polity names in a historical basemap so highlight `match` values are exact.
Usage: python3 scripts/list_regions.py public/basemap/borders.geojson [filter-text]"""
import sys, json
d = json.load(open(sys.argv[1]))
q = (sys.argv[2] if len(sys.argv) > 2 else "").lower()
seen = set()
for f in d["features"]:
    p = f["properties"]; key = (p.get("NAME"), p.get("SUBJECTO"), p.get("PARTOF"))
    if key in seen: continue
    seen.add(key)
    if q in " ".join(str(x) for x in key).lower():
        print(f"NAME={key[0]!r:45} SUBJECTO={key[1]!r:35} PARTOF={key[2]!r}")
