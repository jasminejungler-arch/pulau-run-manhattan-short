"""Render one still per beat (mid-beat, after the camera settles) and a numbered contact sheet.
Usage: python3 scripts/storyboard.py public/story.json out/storyboard  [--browser-executable=PATH]"""
import sys, json, subprocess, os
from PIL import Image, ImageDraw, ImageFont
story = json.load(open(sys.argv[1])); out = sys.argv[2]; extra = sys.argv[3:]
os.makedirs(out, exist_ok=True); fps = story.get("fps", 30); paths = []
for i, b in enumerate(story["beats"]):
    t = b["start"] + min(b["end"] - b["start"] - 0.1, max(1.4, (b["end"] - b["start"]) * 0.6))
    p = os.path.join(out, f"beat_{i+1:02d}.png")
    subprocess.run(["npx", "remotion", "still", "src/index.ts", "MapShort", p, f"--frame={int(t*fps)}", "--log=error", *extra], check=True)
    paths.append((p, b))
cols = 4; tw, th = 360, 640; rows = (len(paths) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * (th + 90)), "#f4efe3"); d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype("public/fonts/Gelasio.ttf", 20)
except Exception: font = ImageFont.load_default()
for k, (p, b) in enumerate(paths):
    x, y = (k % cols) * tw, (k // cols) * (th + 90)
    sheet.paste(Image.open(p).resize((tw, th)), (x, y))
    note = f"{k+1}. {b['start']:.1f}-{b['end']:.1f}s  " + (b.get("note") or "")
    for j in range(0, min(len(note), 90), 30):
        d.text((x + 8, y + th + 6 + j // 30 * 26), note[j:j+30], fill="#222", font=font)
sheet.save(os.path.join(out, "storyboard_sheet.png")); print("storyboard:", len(paths), "beats")
