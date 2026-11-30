"""Exact screen-space bounding-box collision auditor for Historical Map Short.
Reproduces geo.ts Mercator projection & Video.tsx layout to catch ANY character/label/bubble/callout overlap
before rendering on GitHub Actions!
Usage: python3 scripts/check_layout.py public/story.json
"""
import json, math, sys

W, H = 1080.0, 1920.0
SCALE = W / (2.0 * math.pi)
CH_SCALE_MAP = 0.60
CH_SCALE_SCENE = 1.38


def project(ll):
    lon, lat = ll
    x = math.radians(lon) * SCALE
    y = -math.log(math.tan(math.pi / 4.0 + math.radians(lat) / 2.0)) * SCALE
    return (x, y)


def geo_to_screen(cam, ll):
    cx, cy = project(cam["center"])
    px, py = project(ll)
    z = cam["zoom"]
    return (W / 2.0 + (px - cx) * z, H * 0.46 + (py - cy) * z)


def box_overlap(a, b, pad=8.0):
    ax0, ay0, ax1, ay1 = a
    bx0, by0, bx1, by1 = b
    ix = min(ax1, bx1) - max(ax0, bx0) + pad
    iy = min(ay1, by1) - max(ay0, by0) + pad
    if ix > 0 and iy > 0:
        return (ix, iy)
    return None


def main():
    story = json.load(open(sys.argv[1], encoding="utf-8"))
    beats = story["beats"]
    active_hl = {}
    issues = 0

    for idx, b in enumerate(beats):
        mode = b.get("mode", "map")
        if b.get("clearHighlights") is True:
            active_hl.clear()
        elif isinstance(b.get("clearHighlights"), list):
            for k in b["clearHighlights"]:
                active_hl.pop(k, None)
        for h in b.get("highlights", []):
            key = "|".join(h["match"])
            active_hl[key] = h

        cam = b.get("camera")
        boxes = []  # (label, (x0, y0, x1, y1), kind)

        # 1. Fixed UI safe zones: dateBadge & captions
        if b.get("dateBadge"):
            bw = len(b["dateBadge"]) * 19 + 64
            boxes.append(("UI:dateBadge", (52, 56, 52 + bw, 128), "ui"))
        boxes.append(("UI:captions", (56, H * 0.785, W - 56, H * 0.90), "ui"))

        # 2. Active country labels + flags (map mode)
        if mode == "map" and cam:
            for key, h in active_hl.items():
                if not h.get("label") or not h.get("labelAt"):
                    continue
                x, y = geo_to_screen(cam, h["labelAt"])
                if not (-100 <= x <= W + 100 and -100 <= y <= H + 100):
                    continue
                sz = h.get("labelSize", 48)
                tw = len(h["label"]) * sz * 0.56
                top = y - (sz * 2.05 if h.get("flag") else sz * 0.9)
                boxes.append((f"MapLabel:{h['label']}", (x - tw / 2, top, x + tw / 2, y + 12), "text"))

        # 3. Pins + pin labels
        if mode == "map" and cam:
            for p in b.get("pins", []):
                x, y = geo_to_screen(cam, p["at"])
                s = p.get("size", 1.0)
                boxes.append((f"PinIcon:{p.get('label', p.get('icon'))}", (x - 42 * s, y - 95 * s, x + 42 * s, y + 8 * s), "icon"))
                if p.get("label"):
                    side = p.get("labelSide", "right")
                    lx = (64 if side == "right" else (-64 if side == "left" else 0)) * s
                    ly = (-138 if side == "top" else (56 if side == "bottom" else -24)) * s
                    tw = len(p["label"]) * 22 * s
                    if side == "right":
                        tx0, tx1 = x + lx, x + lx + tw
                    elif side == "left":
                        tx0, tx1 = x + lx - tw, x + lx
                    else:
                        tx0, tx1 = x + lx - tw / 2, x + lx + tw / 2
                    boxes.append((f"PinText:{p['label']}", (tx0, y + ly - 32 * s, tx1, y + ly + 8 * s), "text"))

        # 4. Route labels
        if mode == "map" and cam:
            for r in b.get("routes", []):
                if r.get("label"):
                    ax, ay = geo_to_screen(cam, r["from"])
                    bx, by = geo_to_screen(cam, r["to"])
                    mx = (ax + bx) / 2.0 + 125
                    my = (ay + by) / 2.0
                    tw = len(r["label"]) * 21
                    boxes.append((f"RouteText:{r['label']}", (mx, my - 34, mx + tw, my + 8), "text"))

        # 5. Callout badge
        if b.get("callout"):
            co = b["callout"]
            if co.get("at") and cam:
                px, py = geo_to_screen(cam, co["at"])
            else:
                px, py = co.get("x", 0.5) * W, co.get("y", 0.4) * H
            bx = min(W - 220, max(220, px))
            by = min(H * 0.68, max(190, py + co.get("dy", -220)))
            tw = max(152, len(co["text"]) * 36 * 0.62 + 58)
            boxes.append((f"Callout:{co['text']}", (bx - tw / 2, by - 72, bx + tw / 2, by), "text"))

        # 6. Characters + speech bubbles (check start position AND end position if moving!)
        for ci, c in enumerate(b.get("characters", [])):
            s = (CH_SCALE_SCENE if mode == "scene" else CH_SCALE_MAP) * c.get("size", 1.0)
            positions = []
            if mode == "scene":
                positions.append(("start", (c.get("x", 0.5) * W, c.get("y", 0.8) * H)))
                if c.get("moveTo"):
                    positions.append(("end", (c["moveTo"][0] * W, c["moveTo"][1] * H)))
            elif cam:
                positions.append(("start", geo_to_screen(cam, c["at"])))
                if c.get("moveTo"):
                    positions.append(("end", geo_to_screen(cam, c["moveTo"])))
            for tag, (x, y) in positions:
                # Chibi body+head is ~160*s wide, ~325*s tall anchored at feet (x, y)
                cw = 152 * s
                ch = 325 * s
                boxes.append((f"Char:{c['id']}({tag})", (x - cw / 2, y - ch, x + cw / 2, y), f"char:{ci}:{tag}"))
                if c.get("bubble") and tag == "start":
                    btxt = c["bubble"]["text"]
                    bw = max(152, len(btxt) * 36 * 0.62 + 58)
                    face = c.get("face", "right")
                    bx = min(W - 210, max(210, x + (-42 if face == "left" else 42)))
                    by = max(150, (y - 335 * s) - 28)
                    boxes.append((f"Bubble:{c['id']}:{btxt}", (bx - bw / 2, by - 72, bx + bw / 2, by + 16), f"bubble:{ci}"))

        # Pairwise collision check
        beat_issues = []
        for i in range(len(boxes)):
            n1, r1, k1 = boxes[i]
            # Screen edge check for non-UI boxes
            if k1 != "ui" and not n1.endswith("(end)"):
                if r1[0] < 12 or r1[2] > W - 12 or r1[1] < 20 or r1[3] > H - 20:
                    beat_issues.append(f"  OUT-OF-FRAME: {n1} box={[round(v) for v in r1]}")
            for j in range(i + 1, len(boxes)):
                n2, r2, k2 = boxes[j]
                if k1 == "ui" and k2 == "ui":
                    continue
                # Skip comparing same character's start vs end or its own bubble
                if k1.startswith("char:") and k2.startswith("char:") and k1.split(":")[1] == k2.split(":")[1]:
                    continue
                if k1.startswith("char:") and k2.startswith("bubble:") and k1.split(":")[1] == k2.split(":")[1]:
                    continue
                if k2.startswith("char:") and k1.startswith("bubble:") and k2.split(":")[1] == k1.split(":")[1]:
                    continue
                # Skip comparing moving end position with start position of another moving char
                if "(end)" in n1 and "(start)" in n2:
                    continue
                if "(end)" in n2 and "(start)" in n1:
                    continue
                # Pin icon + its own pin text is expected adjacent
                if n1.startswith("PinIcon:") and n2.startswith("PinText:") and n1.split(":")[1] == n2.split(":")[1]:
                    continue
                ov = box_overlap(r1, r2, pad=4.0)
                if ov:
                    beat_issues.append(f"  OVERLAP ({ov[0]:.0f}x{ov[1]:.0f}px): {n1} <-> {n2}")

        if beat_issues:
            print(f"Beat {idx + 1} ({b['start']:.1f}-{b['end']:.1f}s, {mode}):")
            for msg in beat_issues:
                print(msg)
            issues += len(beat_issues)

    if issues == 0:
        print("LAYOUT CHECK: 0 OVERLAPS ACROSS ALL", len(beats), "BEATS! 100% CLEAN!")
    else:
        print(f"TOTAL LAYOUT ISSUES: {issues}")
        sys.exit(1)


if __name__ == "__main__":
    main()
