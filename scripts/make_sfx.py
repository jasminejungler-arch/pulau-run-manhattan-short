"""Procedural foley library for map shorts -> public/sfx/*.wav (44.1 kHz, 16-bit mono).
Usage: python3 scripts/make_sfx.py public/sfx
All sounds are synthesized (royalty-free). No background loops, no voice beeps."""
import sys, os, wave
import numpy as np
from scipy.signal import butter, lfilter

SR = 44100
rng = np.random.default_rng(7)

def bp(x, lo, hi, o=3):
    n = SR / 2
    b, a = butter(o, [max(lo / n, 1e-3), min(hi / n, 0.999)], btype="band")
    return lfilter(b, a, x)

def lp(x, c, o=3):
    b, a = butter(o, min(c / (SR / 2), 0.999), btype="low")
    return lfilter(b, a, x)

def T(d):
    return np.linspace(0, d, int(SR * d), endpoint=False)

def noise(d):
    return rng.normal(0, 1, int(SR * d))

def sweep(f0, f1, d):
    f = np.linspace(f0, f1, int(SR * d))
    return np.sin(2 * np.pi * np.cumsum(f) / SR)

def whoosh(d=0.5):
    t = T(d); n = noise(d)
    a = bp(n[: len(n) // 2], 150, 900); b = bp(n[len(n) // 2 :], 600, 3000)
    return np.concatenate([a, b]) * np.sin(np.pi * t / d) ** 1.8

def pop():  # characters / icons popping in
    d = 0.12; t = T(d)
    return sweep(300, 900, d) * np.exp(-t * 28) + bp(noise(d), 1500, 5000) * np.exp(-t * 60) * 0.3

def bounce():  # wooden pawn landing
    d = 0.3; t = T(d)
    return sweep(220, 70, d) * np.exp(-t * 16) + bp(noise(d), 400, 1800) * np.exp(-t * 40) * 0.5

def chalk(d=0.6):  # map fill / territory paint
    t = T(d)
    return bp(noise(d), 2000, 7000) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)) * np.sin(np.pi * t / d)

def sword_draw(d=0.6):
    t = T(d)
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2400, 5), (3600, 7), (5200, 9)])
    return bp(noise(d), 3000, 9000) * np.exp(-t * 6) * 0.6 + ring * 0.35 * np.clip(t / 0.15, 0, 1)

def clash():
    d = 0.7; t = T(d)
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(1800, 6), (2750, 8), (4100, 10), (5300, 12)])
    return ring * 0.5 + bp(noise(d), 2000, 8000) * np.exp(-t * 40)

def rewind(d=0.8):
    t = T(d)
    return (sweep(2200, 400, d) * 0.4 + bp(noise(d), 800, 4000) * 0.4) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 18 * t))) * np.sin(np.pi * t / d)

def waves(d=4.0):
    t = T(d)
    return lp(noise(d), 700) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.35 * t)) * np.minimum(1, np.minimum(t, d - t) / 0.4) * 1.5

def horn(d=1.4, f=147.0):
    t = T(d); env = np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.4)
    return lp(sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 8)), 1800) * env * 0.6

def arrow():
    d = 0.35; t = T(d)
    return bp(noise(d), 1500, 6000) * np.exp(-((t - 0.15) ** 2) / 0.004)

def boom(d=1.2):  # cannon / explosion / battle icon
    t = T(d)
    return lp(noise(d), 260) * np.exp(-t * 4) * 3 + sweep(90, 35, d) * np.exp(-t * 5)

def jawdrop():
    d = 0.6; t = T(d)
    return sweep(500, 90, d) * np.exp(-t * 3) * 0.7 + bp(noise(d), 300, 2000) * (np.sin(2 * np.pi * 22 * t) > 0) * np.exp(-t * 5) * 0.3

def march(d=3.0):
    out = np.zeros(int(SR * d))
    for k in np.arange(0, d - 0.1, 0.27):
        i = int(k * SR); s = bp(noise(0.08), 200, 2500) * np.exp(-T(0.08) * 50)
        out[i : i + len(s)] += s * (0.7 + 0.3 * rng.random())
    return out

def bell(d=2.6, f=196.0):
    t = T(d)
    return sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) * a for m, k, a in [(1, 1.2, 1), (2.76, 2.0, 0.5), (5.4, 3, 0.25)])

def tear():
    d = 0.9; t = T(d)
    return bp(noise(d), 800, 5000) * (rng.random(len(t)) > 0.6) * np.sin(np.pi * t / d)

def chime(f=1046.5, d=0.5):
    t = T(d)
    return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2 * t)) * np.exp(-t * 7)

def coins():
    out = np.zeros(int(SR * 0.8))
    for k in range(7):
        i = int((0.05 + k * 0.09 + rng.random() * 0.03) * SR); f = 3000 + rng.random() * 2500
        s = np.sin(2 * np.pi * f * T(0.15)) * np.exp(-T(0.15) * 30)
        out[i : i + len(s)] += s * 0.5
    return out

def cheer(d=2.5):
    t = T(d)
    return bp(noise(d), 300, 3500) * (0.7 + 0.3 * np.sin(2 * np.pi * 3 * t)) * np.minimum(1, np.minimum(t / 0.3, (d - t) / 0.8))

def sad_trombone():
    out = []
    for f, d in [(294, 0.35), (277, 0.35), (262, 0.35), (247, 0.9)]:
        t = T(d)
        out.append(lp(sum(np.sin(2 * np.pi * f * (1 + 0.01 * np.sin(2 * np.pi * 6 * t)) * k * t) / k for k in range(1, 6)), 2000) * np.minimum(1, (d - t) / 0.08))
    return np.concatenate(out) * 0.5

def ding():
    return chime(1568, 0.7) * 0.8

def paper():
    d = 0.4; t = T(d)
    return bp(noise(d), 1200, 6000) * np.sin(np.pi * t / d) * (rng.random(len(t)) > 0.3)

def gong(d=3.0, f=110.0):
    t = T(d)
    # Warm Javanese bronze gong with gentle ombak shimmer
    ombak = 1.0 + 0.16 * np.sin(2 * np.pi * 2.2 * t)
    body = sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) * a for m, k, a in [(1.0, 0.9, 1.0), (2.01, 1.4, 0.48), (2.98, 2.2, 0.24), (4.12, 3.0, 0.12)])
    strike = lp(noise(d), 500) * np.exp(-t * 28) * 0.4
    return lp((body * ombak + strike) * np.minimum(1, t / 0.015), 2400)

def war_drum(d=1.0):
    t = T(d)
    thump = sweep(125, 48, d) * np.exp(-t * 6.5)
    skin = bp(noise(d), 180, 900) * np.exp(-t * 24) * 0.45
    return lp(thump + skin, 1200)

LIB = {
    "whoosh": whoosh, "pop": pop, "bounce": bounce, "chalk": chalk, "sword_draw": sword_draw, "clash": clash,
    "rewind": rewind, "waves": waves, "horn": horn, "arrow": arrow, "boom": boom, "jawdrop": jawdrop,
    "march": march, "bell": bell, "tear": tear, "chime": chime, "coins": coins, "cheer": cheer,
    "sad_trombone": sad_trombone, "ding": ding, "paper": paper, "gong": gong, "war_drum": war_drum,
}

def write(path, x):
    x = np.asarray(x, dtype=np.float64)
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.89
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "public/sfx"
    os.makedirs(out, exist_ok=True)
    for name, fn in LIB.items():
        write(os.path.join(out, name + ".wav"), fn())
    print("wrote", len(LIB), "sfx to", out)
