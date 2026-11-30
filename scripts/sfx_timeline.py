"""Build a clickable SFX timeline page (approve before mixing).
Usage: python3 scripts/sfx_timeline.py public/story.json out/sfx_timeline.html"""
import sys, json, base64, os, html
story = json.load(open(sys.argv[1]))
root = os.path.dirname(sys.argv[1])
beats = story["beats"]
def beat_for(t):
    for i, b in enumerate(beats):
        if b["start"] <= t < b["end"]:
            return i, b
    return len(beats) - 1, beats[-1]
cache = {}
def src(f):
    if f not in cache:
        cache[f] = "data:audio/wav;base64," + base64.b64encode(open(os.path.join(root, "sfx", f), "rb").read()).decode()
    return cache[f]
rows = []
for s in sorted(story.get("sfx", []), key=lambda s: s["t"]):
    i, b = beat_for(s["t"])
    what = b.get("note") or b.get("year") or b.get("mode", "map")
    rows.append(f"""<tr><td>{s['t']:.2f}s</td><td>Beat {i+1}</td><td>{html.escape(str(what))}</td>
<td><button onclick="new Audio('{src(s['file'])}').play()">&#9654; {html.escape(s['file'])}</button></td><td>{s.get('gain',0.7)}</td></tr>""")
page = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>SFX timeline – {html.escape(story['title'])}</title>
<style>body{{font-family:system-ui,sans-serif;background:#f4efe3;margin:24px;color:#222}}table{{border-collapse:collapse;width:100%}}
td,th{{padding:10px;border-bottom:1px solid #d8ccb0;text-align:left}}button{{padding:8px 14px;border-radius:8px;border:2px solid #222;background:#ffe14d;font-weight:700;cursor:pointer}}</style></head>
<body><h1>SFX timeline – {html.escape(story['title'])}</h1><p>Click to hear each effect against its visual beat. Approve or ask for changes before it is mixed into the video.</p>
<table><tr><th>Time</th><th>Beat</th><th>Visual</th><th>Effect</th><th>Gain</th></tr>{''.join(rows)}</table></body></html>"""
open(sys.argv[2], "w").write(page)
print("wrote", sys.argv[2], len(rows), "cues")
