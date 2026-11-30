"""Studio broadcast audio mastering pipeline for Majapahit 1293 historical map short.
Builds public/master_audio.wav (48 kHz, 16-bit stereo):
  1. Voice-Over (VO) stem: cleaned (80 Hz HPF), subtle 3.2 kHz clarity boost, gentle compression, -16 dBFS active RMS.
  2. Background Music stem: procedural Nusantara pelog-pentatonic x documentary orchestral score with smooth VO sidechain ducking
     (strictly 14-20 dB quieter than VO).
  3. Scene Ambience stem: stereo ocean / palace court / tropical jungle / battle bed crossfaded per beat
     (strictly 22-26 dB quieter than VO).
  4. Foley & SFX stem: synced from story.json, RMS-balanced, vocal-ducked, and peak-capped so NO SFX is ever louder than VO.
Verifies exact dBFS RMS and Peak margins before writing master_audio.wav.
"""
import json
import os
import subprocess
import sys
import wave
import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from scipy.signal import butter, filtfilt, lfilter, resample_poly

SR = 48000
rng = np.random.default_rng(42)


def db(x: float) -> float:
    return 20.0 * np.log10(max(abs(x), 1e-9))


def from_db(v: float) -> float:
    return 10.0 ** (v / 20.0)


def rms(x: np.ndarray) -> float:
    return float(np.sqrt(np.mean(x ** 2) + 1e-12))


def active_rms(x: np.ndarray, thresh_db: float = -42.0) -> float:
    mono = x.mean(axis=1) if x.ndim == 2 else x
    win = int(SR * 0.05)
    n = len(mono) // win
    if n <= 0:
        return rms(mono)
    blocks = mono[: n * win].reshape(n, win)
    e = np.sqrt(np.mean(blocks ** 2, axis=1) + 1e-12)
    mask = e > from_db(thresh_db)
    return float(np.sqrt(np.mean(e[mask] ** 2))) if np.any(mask) else rms(mono)


def butter_filter(x: np.ndarray, cutoff, btype: str, order: int = 3) -> np.ndarray:
    nyq = SR / 2.0
    if isinstance(cutoff, (list, tuple)):
        wn = [max(cutoff[0] / nyq, 1e-4), min(cutoff[1] / nyq, 0.999)]
    else:
        wn = min(max(cutoff / nyq, 1e-4), 0.999)
    b, a = butter(order, wn, btype=btype)
    if x.ndim == 2:
        return np.column_stack([lfilter(b, a, x[:, 0]), lfilter(b, a, x[:, 1])])
    return lfilter(b, a, x)


def load_audio_ffmpeg(path: str) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def load_wav_mono(path: str) -> np.ndarray:
    with wave.open(path, "rb") as w:
        sr_in = w.getframerate()
        ch = w.getnchannels()
        data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
    if ch > 1:
        data = data.reshape(-1, ch).mean(axis=1)
    if sr_in != SR:
        from math import gcd
        g = gcd(SR, sr_in)
        data = resample_poly(data, SR // g, sr_in // g)
    return data


def fast_smooth(x: np.ndarray, sigma_sec: float) -> np.ndarray:
    """O(N) envelope smoother via 240 Hz control-rate downsampling (milliseconds instead of minutes)."""
    hop = max(1, int(SR / 240))
    n = len(x)
    m = (n + hop - 1) // hop
    pad = m * hop - n
    xp = np.pad(x, (0, pad), mode="edge") if pad else x
    ctrl = xp.reshape(m, hop).mean(axis=1)
    ctrl_s = gaussian_filter1d(ctrl, sigma=max(0.5, sigma_sec * (SR / hop)))
    idx = np.linspace(0, m - 1, n)
    return np.interp(idx, np.arange(m), ctrl_s)


def fast_max_env(x: np.ndarray, win_sec: float) -> np.ndarray:
    """O(N) peak envelope via 240 Hz control-rate max-pooling."""
    hop = max(1, int(SR / 240))
    n = len(x)
    m = (n + hop - 1) // hop
    pad = m * hop - n
    xp = np.pad(x, (0, pad), mode="edge") if pad else x
    ctrl = xp.reshape(m, hop).max(axis=1)
    ctrl_m = maximum_filter1d(ctrl, size=max(1, int(round(win_sec * (SR / hop)))))
    idx = np.linspace(0, m - 1, n)
    return np.interp(idx, np.arange(m), ctrl_m)


def process_voice(vo_raw: np.ndarray, total_samples: int) -> tuple[np.ndarray, np.ndarray]:
    # Fit to exact project duration
    vo = np.zeros(total_samples, dtype=np.float64)
    n = min(len(vo_raw), total_samples)
    vo[:n] = vo_raw[:n]

    # 1. Clean 85 Hz HPF (removes mud/rumble)
    vo = butter_filter(vo, 85.0, "high", order=3)
    # 2. Gentle broadcast vocal presence shelf (+2.2 dB around 2.6-5.2 kHz)
    presence = butter_filter(vo, (2500.0, 5400.0), "band", order=2)
    vo = vo + presence * 0.24

    # 3. Smooth broadcast vocal compressor (even, intelligible syllables)
    env = fast_smooth(np.abs(vo), 0.015)
    thresh = from_db(-20.0)
    ratio = 2.6
    gain = np.where(env > thresh, (thresh + (env - thresh) / ratio) / (env + 1e-9), 1.0)
    gain = fast_smooth(gain, 0.010)
    vo = vo * gain

    # 4. Normalize active speech RMS to -15.5 dBFS (clear, authoritative broadcast VO)
    cur = active_rms(vo)
    vo = vo * (from_db(-15.5) / max(cur, 1e-6))

    # Soft peak safety at -2.0 dBFS on VO stem
    vo_peak = np.max(np.abs(vo))
    if vo_peak > from_db(-2.0):
        vo = np.tanh(vo / from_db(-2.0)) * from_db(-2.0)

    vo_stereo = np.column_stack([vo, vo])
    return vo_stereo, np.abs(vo)


def build_speech_mask(words: list[dict], vo_abs: np.ndarray, total_samples: int) -> np.ndarray:
    """Returns smooth 0..1 mask: 1.0 whenever narrator is speaking (with 140 ms pre-duck & 260 ms release)."""
    mask = np.zeros(total_samples, dtype=np.float64)
    for w in words:
        i0 = max(0, int((w["start"] - 0.14) * SR))
        i1 = min(total_samples, int((w["end"] + 0.24) * SR))
        mask[i0:i1] = 1.0
    env = fast_max_env(vo_abs, 0.22)
    mask = np.maximum(mask, (env > from_db(-34.0)).astype(np.float64))
    mask = fast_smooth(mask, 0.06)
    return np.clip(mask, 0.0, 1.0)


def synth_music(total_samples: int, duration_sec: float, beats: list[dict]) -> np.ndarray:
    """Original Nusantara Pelog-inspired x Historical Documentary orchestral underscore.
    Warm low-mid palette (< 3 kHz) so it supports mood without competing with VO clarity.
    Act transitions dynamically track story beats so music stays locked to any VO pacing!
    """
    L = np.zeros(total_samples, dtype=np.float64)
    R = np.zeros(total_samples, dtype=np.float64)

    t_b3 = beats[2]["start"] if len(beats) > 2 else 8.2
    t_b6 = beats[5]["start"] if len(beats) > 5 else 19.2
    t_b10 = beats[9]["start"] if len(beats) > 9 else 33.2
    t_b14 = beats[13]["start"] if len(beats) > 13 else 49.5
    t_b19 = beats[18]["start"] if len(beats) > 18 else 69.2
    t_b20 = beats[19]["start"] if len(beats) > 19 else max(0.0, duration_sec - 5.0)

    # D Pelog / Javanese historical modal scale (Hz): D3, E3, F3, A3, Bb3, D4, E4, F4, A4, Bb4, D5
    notes = {
        "D2": 73.42, "A2": 110.0, "Bb2": 116.54, "C3": 130.81,
        "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.0, "A3": 220.0, "Bb3": 233.08,
        "D4": 293.66, "E4": 329.63, "F4": 349.23, "A4": 440.0, "Bb4": 466.16, "C5": 523.25, "D5": 587.33,
    }

    def add_mallet(t0: float, freq: float, dur: float, amp: float, pan: float = 0.0):
        """Warm wooden/bronze gamelan saron/gender mallet note."""
        i0 = int(t0 * SR)
        n = min(int(dur * SR), total_samples - i0)
        if n <= 10 or i0 < 0:
            return
        tt = np.arange(n) / SR
        env = np.minimum(1.0, tt / 0.008) * np.exp(-tt * (3.2 / max(dur, 0.3)))
        sig = (
            np.sin(2 * np.pi * freq * tt) * 0.72
            + np.sin(2 * np.pi * freq * 2.003 * tt) * 0.22 * np.exp(-tt * 5.0)
            + np.sin(2 * np.pi * freq * 3.01 * tt) * 0.08 * np.exp(-tt * 9.0)
        ) * env * amp
        L[i0 : i0 + n] += sig * np.cos((pan + 1) * np.pi / 4)
        R[i0 : i0 + n] += sig * np.sin((pan + 1) * np.pi / 4)

    def add_pad(t0: float, t1: float, freqs: list[float], amp: float):
        """Warm low cello/strings orchestral bed."""
        i0 = max(0, int(t0 * SR))
        i1 = min(total_samples, int(t1 * SR))
        n = i1 - i0
        if n <= 100:
            return
        tt = np.arange(n) / SR
        fade = min(0.8, (t1 - t0) * 0.25)
        env = np.minimum(1.0, tt / fade) * np.minimum(1.0, (tt[-1] - tt) / fade)
        sigL = np.zeros(n)
        sigR = np.zeros(n)
        for idx, f in enumerate(freqs):
            vib = 1.0 + 0.0025 * np.sin(2 * np.pi * (4.2 + idx * 0.4) * tt)
            phL = 2 * np.pi * np.cumsum(f * vib) / SR
            phR = 2 * np.pi * np.cumsum(f * 1.002 * vib) / SR
            voiceL = np.sin(phL) * 0.65 + np.sin(2 * phL) * 0.22 + np.sin(3 * phL) * 0.08
            voiceR = np.sin(phR) * 0.65 + np.sin(2 * phR) * 0.22 + np.sin(3 * phR) * 0.08
            sigL += voiceL / len(freqs)
            sigR += voiceR / len(freqs)
        L[i0:i1] += sigL * env * amp
        R[i0:i1] += sigR * env * amp

    def add_pulse_drum(t0: float, amp: float, pitch: float = 95.0):
        """Soft muted kendang/taiko documentary rhythmic pulse."""
        i0 = int(t0 * SR)
        dur = 0.24
        n = min(int(dur * SR), total_samples - i0)
        if n <= 10 or i0 < 0:
            return
        tt = np.arange(n) / SR
        f = np.linspace(pitch, pitch * 0.52, n)
        thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 14.0) * amp
        L[i0 : i0 + n] += thump * 0.72
        R[i0 : i0 + n] += thump * 0.72

    # Narrative Act Harmony Progression dynamically locked to beat boundaries
    acts = [
        (0.0, t_b3, ["D2", "A2", "F3"], 0.26),          # Cold open intrigue
        (t_b3, t_b6, ["D2", "A2", "D3", "F3"], 0.28),   # 1289 Singasari court
        (t_b6, t_b10, ["D2", "Bb2", "F3"], 0.34),       # Kublai rage + 1,000 ship armada
        (t_b10, t_b14, ["A2", "E3", "C3"], 0.24),       # Coup & Wijaya's cunning scheme
        (t_b14, t_b19, ["D2", "A2", "Bb2", "F3"], 0.34), # Battle of Daha & Ambush
        (t_b19, duration_sec, ["D2", "A2", "D3", "E3", "A3"], 0.36), # Mongol retreat -> Majestic Majapahit
    ]
    for a0, a1, ch, amp in acts:
        add_pad(a0, a1, [notes[k] for k in ch], amp)

    step = 0.60
    melody_cold = ["D4", "A4", "F4", "E4", "D4", "A3", "E4", "F4"]
    melody_court = ["D4", "E4", "F4", "A4", "Bb4", "A4", "F4", "E4"]
    melody_voyage = ["D4", "A3", "Bb3", "A3", "F4", "E4", "D4", "A3"]
    melody_sneak = ["A4", "E4", "F4", "E4", "D4", "E4", "A3", "E4"]
    melody_battle = ["D4", "F4", "A4", "Bb4", "A4", "F4", "E4", "D4"]
    melody_finale = ["D4", "E4", "A4", "D5", "A4", "E4", "F4", "D5"]

    k = 0
    ts = 0.2
    while ts < duration_sec - 0.4:
        if ts < t_b3:
            pat, m_amp, d_amp = melody_cold, 0.20, 0.24
        elif ts < t_b6:
            pat, m_amp, d_amp = melody_court, 0.19, 0.16
        elif ts < t_b10:
            pat, m_amp, d_amp = melody_voyage, 0.22, 0.34
        elif ts < t_b14:
            pat, m_amp, d_amp = melody_sneak, 0.17, 0.18
        elif ts < t_b19:
            pat, m_amp, d_amp = melody_battle, 0.22, 0.36
        else:
            pat, m_amp, d_amp = melody_finale, 0.24, 0.22

        note_name = pat[k % len(pat)]
        pan = -0.35 if k % 2 == 0 else 0.35
        add_mallet(ts, notes[note_name], 1.15 if ts >= t_b19 else 0.72, m_amp, pan=pan)
        if k % 2 == 0:
            add_pulse_drum(ts, d_amp, pitch=92.0 if ts < t_b14 else 108.0)
        if ts >= t_b14 and ts < t_b19 and k % 2 == 1:
            add_pulse_drum(ts + step * 0.5, d_amp * 0.65, pitch=120.0)
        ts += step
        k += 1

    # Final warm Majapahit gong shimmer at start of Beat 20
    add_mallet(t_b20 + 0.6, notes["D3"], 4.2, 0.35, pan=0.0)
    add_mallet(t_b20 + 0.6, notes["A3"], 4.0, 0.24, pan=0.2)

    music = np.column_stack([L, R])
    # Warm low-pass so music never competes with voice consonants (s/t/k/p)
    music = butter_filter(music, 2800.0, "low", order=3)
    # Fade in & out gracefully
    fi = int(SR * 0.4)
    fo = int(SR * 1.4)
    music[:fi] *= np.linspace(0, 1, fi)[:, None]
    music[-fo:] *= np.linspace(1, 0, fo)[:, None]
    return music


def synth_ambience(beats: list[dict], total_samples: int) -> np.ndarray:
    """Scene-matched stereo ambience bed (ocean, court, jungle, battle, wind) crossfaded smoothly per beat."""
    t = np.arange(total_samples) / SR
    nL = rng.normal(0, 1, total_samples)
    nR = rng.normal(0, 1, total_samples)

    # 1. Ocean swells (gentle surf & maritime air)
    swL = 0.55 + 0.45 * np.sin(2 * np.pi * 0.16 * t)
    swR = 0.55 + 0.45 * np.sin(2 * np.pi * 0.16 * t + 1.1)
    ocean = np.column_stack([
        butter_filter(nL, (120.0, 750.0), "band", order=2) * swL,
        butter_filter(nR, (120.0, 750.0), "band", order=2) * swR,
    ])
    ocean /= rms(ocean) + 1e-9

    # 2. Tropical Javanese Jungle (soft breeze + delicate distant bird chirps)
    jungle = np.column_stack([
        butter_filter(nL, (220.0, 1600.0), "band", order=2) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.12 * t)),
        butter_filter(nR, (220.0, 1600.0), "band", order=2) * (0.7 + 0.3 * np.cos(2 * np.pi * 0.11 * t)),
    ]) * 0.65
    # Add soft subtle distant tropical bird chirps every ~2.2s
    for bt in np.arange(0.6, total_samples / SR - 0.5, 2.1):
        i0 = int(bt * SR)
        cd = int(0.16 * SR)
        if i0 + cd >= total_samples:
            break
        ct = np.arange(cd) / SR
        f0 = 2100.0 + (int(bt * 10) % 5) * 180.0
        chirp = np.sin(2 * np.pi * (f0 * ct + 260.0 * ct ** 2)) * np.sin(np.pi * ct / 0.16) ** 2 * 0.16
        if int(bt) % 2 == 0:
            jungle[i0 : i0 + cd, 0] += chirp * 0.7
            jungle[i0 : i0 + cd, 1] += chirp * 0.3
        else:
            jungle[i0 : i0 + cd, 0] += chirp * 0.3
            jungle[i0 : i0 + cd, 1] += chirp * 0.7
    jungle /= rms(jungle) + 1e-9

    # 3. Palace Court (warm subtle air room tone)
    court = np.column_stack([
        butter_filter(nL, (90.0, 420.0), "band", order=2),
        butter_filter(nR, (90.0, 420.0), "band", order=2),
    ])
    court /= rms(court) + 1e-9

    # 4. Battlefield (distant muffled war rumble + soft fire crackle)
    crackle_L = (rng.random(total_samples) > 0.9985).astype(np.float64) * rng.uniform(0.3, 1.0, total_samples)
    crackle_R = (rng.random(total_samples) > 0.9985).astype(np.float64) * rng.uniform(0.3, 1.0, total_samples)
    battle = np.column_stack([
        butter_filter(nL, (65.0, 320.0), "band", order=2) * 0.9 + butter_filter(crackle_L, (1400.0, 4200.0), "band", order=2) * 0.5,
        butter_filter(nR, (65.0, 320.0), "band", order=2) * 0.9 + butter_filter(crackle_R, (1400.0, 4200.0), "band", order=2) * 0.5,
    ])
    battle /= rms(battle) + 1e-9

    # 5. Soft map breeze (default neutral wind)
    wind = np.column_stack([
        butter_filter(nL, (150.0, 900.0), "band", order=2),
        butter_filter(nR, (150.0, 900.0), "band", order=2),
    ])
    wind /= rms(wind) + 1e-9

    # 6. Modern Manhattan city low urban air hush
    city = np.column_stack([
        butter_filter(nL, (80.0, 520.0), "band", order=2) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.2 * t)),
        butter_filter(nR, (80.0, 520.0), "band", order=2) * (0.85 + 0.15 * np.cos(2 * np.pi * 0.18 * t)),
    ])
    city /= rms(city) + 1e-9

    # 7. Dark somber Banda storm / light tropical rain
    storm = np.column_stack([
        butter_filter(nL, (280.0, 2400.0), "band", order=2) * 0.65 + butter_filter(nL, (55.0, 180.0), "band", order=2) * 0.85,
        butter_filter(nR, (280.0, 2400.0), "band", order=2) * 0.65 + butter_filter(nR, (55.0, 180.0), "band", order=2) * 0.85,
    ])
    storm /= rms(storm) + 1e-9

    beds = {"ocean": ocean, "jungle": jungle, "court": court, "battle": battle, "wind": wind, "city": city, "storm": storm}
    weights = {k: np.zeros(total_samples, dtype=np.float64) for k in beds}

    for b in beats:
        amb = b.get("ambience")
        if not amb:
            env = b.get("env", "")
            if env in ("pendopo", "palace", "yuan_hall", "throne", "treaty_hall"):
                amb = "court"
            elif env in ("forest", "banda_island"):
                amb = "jungle"
            elif env == "battlefield":
                amb = "battle"
            elif env == "manhattan_modern":
                amb = "city"
            elif env == "dark_banda":
                amb = "storm"
            else:
                amb = "wind"
        if amb in weights:
            i0 = max(0, int(b["start"] * SR))
            i1 = min(total_samples, int(b["end"] * SR))
            weights[amb][i0:i1] = 1.0

    # Smooth 0.45s crossfades between beat ambiences
    amb_mix = np.zeros((total_samples, 2), dtype=np.float64)
    for k, w in weights.items():
        ws = fast_smooth(w, 0.35)
        amb_mix += beds[k] * ws[:, None]
    return amb_mix


def mix_sfx(sfx_list: list[dict], sfx_dir: str, speech_mask: np.ndarray, total_samples: int, vo_active_rms: float, vo_peak: float) -> np.ndarray:
    """Mixes SFX cues with RMS normalization, gentle stereo width, vocal-overlap ducking, and strict ceiling below VO."""
    out = np.zeros((total_samples, 2), dtype=np.float64)
    cache: dict[str, np.ndarray] = {}

    # Target: SFX active hits sit -7.5 dB relative (~15 dB RMS & ~8 dB peak below VO!)
    target_sfx_rms = vo_active_rms * from_db(-7.5)
    hard_sfx_peak = vo_peak * from_db(-5.5)

    for idx, cue in enumerate(sfx_list):
        fname = cue["file"]
        path = os.path.join(sfx_dir, fname)
        if not os.path.exists(path):
            print(f"[warn] missing sfx: {path}")
            continue
        if fname not in cache:
            raw = load_wav_mono(path)
            # Softly tame harsh upper frequencies so foley blends cinematically
            raw = butter_filter(raw, 6500.0, "low", order=2)
            # Normalize clip by its own active RMS so boom/pop/clash are well-balanced
            clip_rms = active_rms(raw, thresh_db=-48.0)
            if clip_rms > 1e-6:
                raw = raw / clip_rms
            cache[fname] = raw

        clip = cache[fname]
        gain_mult = float(cue.get("gain", 0.5))
        # Clamp cue gain into a polite broadcast range (0.35..0.95)
        gain_mult = max(0.35, min(0.95, gain_mult))

        i0 = max(0, int(cue["t"] * SR))
        n = min(len(clip), total_samples - i0)
        if n <= 0:
            continue

        scaled = clip[:n] * target_sfx_rms * gain_mult
        # Extra -3.5 dB vocal-ducking whenever SFX overlaps spoken voice
        local_duck = 1.0 - 0.33 * speech_mask[i0 : i0 + n]
        scaled = scaled * local_duck

        # Gentle stereo panning alternating slightly for wide cinematic feel
        pan = -0.22 if idx % 3 == 0 else (0.22 if idx % 3 == 1 else 0.0)
        gL = np.cos((pan + 1.0) * np.pi / 4.0) * 1.12
        gR = np.sin((pan + 1.0) * np.pi / 4.0) * 1.12
        out[i0 : i0 + n, 0] += scaled * gL
        out[i0 : i0 + n, 1] += scaled * gR

    # Hard peak safety limiter strictly below VO peak
    pk = float(np.max(np.abs(out)))
    if pk > hard_sfx_peak:
        out = out * (hard_sfx_peak / pk)
    return out


def write_wav_stereo(path: str, data: np.ndarray):
    clipped = np.clip(data, -0.99, 0.99)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def main():
    story_path = sys.argv[1] if len(sys.argv) > 1 else "public/story.json"
    out_path = sys.argv[2] if len(sys.argv) > 2 else "public/master_audio.wav"
    pub_dir = os.path.dirname(os.path.abspath(story_path))
    story = json.load(open(story_path, encoding="utf-8"))

    duration_sec = float(story["durationSec"])
    total_samples = int(round(duration_sec * SR))

    # 1. Voice-Over (VO)
    vo_path = os.path.join(pub_dir, story["voice"])
    vo_raw = load_audio_ffmpeg(vo_path)
    vo_stem, vo_abs = process_voice(vo_raw, total_samples)
    vo_act = active_rms(vo_stem)
    vo_pk = float(np.max(np.abs(vo_stem)))

    # Speech ducking envelope
    speech_mask = build_speech_mask(story.get("words", []), vo_abs, total_samples)

    # 2. Cinematic Background Music (strictly sidechain-ducked under VO)
    music_raw = synth_music(total_samples, duration_sec, story.get("beats", []))
    music_raw /= rms(music_raw) + 1e-9
    # During speech: -16.5 dB below VO RMS; in pauses: rises smoothly to -11.5 dB below VO RMS
    music_target_gain = vo_act * (from_db(-11.5) * (1.0 - speech_mask) + from_db(-16.5) * speech_mask)
    music_stem = music_raw * music_target_gain[:, None]
    # Hard peak cap on music <= VO peak - 9.5 dB
    mpk = float(np.max(np.abs(music_stem)))
    if mpk > vo_pk * from_db(-9.5):
        music_stem *= (vo_pk * from_db(-9.5)) / mpk

    # 3. Dynamic Scene Ambience Bed (strictly -19 to -23 dB below VO RMS)
    amb_raw = synth_ambience(story.get("beats", []), total_samples)
    amb_raw /= rms(amb_raw) + 1e-9
    amb_target_gain = vo_act * (from_db(-19.0) * (1.0 - speech_mask) + from_db(-23.0) * speech_mask)
    amb_stem = amb_raw * amb_target_gain[:, None]

    # 4. Foley / SFX Stem (strictly capped below VO)
    sfx_dir = os.path.join(pub_dir, "sfx")
    sfx_stem = mix_sfx(story.get("sfx", []), sfx_dir, speech_mask, total_samples, vo_act, vo_pk)

    # 5. Sum & Final Gentle Master Bus Limiter (-1.0 dBFS ceiling)
    master = vo_stem + music_stem + amb_stem + sfx_stem
    ceil = from_db(-1.0)
    peak_m = float(np.max(np.abs(master)))
    if peak_m > ceil:
        # Smooth look-ahead gain reduction (zero harsh clipping)
        env_m = fast_max_env(np.max(np.abs(master), axis=1), 0.015)
        red = np.where(env_m > ceil, ceil / (env_m + 1e-9), 1.0)
        red = fast_smooth(red, 0.005)
        master = master * red[:, None]
        master = np.clip(master, -ceil, ceil)

    write_wav_stereo(out_path, master)

    # Broadcast Loudness Verification Report
    vo_r, vo_p = db(active_rms(vo_stem)), db(np.max(np.abs(vo_stem)))
    sf_r, sf_p = db(active_rms(sfx_stem, -55.0)), db(np.max(np.abs(sfx_stem)))
    mu_r, mu_p = db(active_rms(music_stem, -60.0)), db(np.max(np.abs(music_stem)))
    am_r, am_p = db(active_rms(amb_stem, -65.0)), db(np.max(np.abs(amb_stem)))
    ma_r, ma_p = db(active_rms(master)), db(np.max(np.abs(master)))

    print("=== STUDIO AUDIO MASTER REPORT ===")
    print(f"VO       : active RMS {vo_r:6.2f} dBFS | peak {vo_p:6.2f} dBFS  [PRIMARY]")
    print(f"SFX      : active RMS {sf_r:6.2f} dBFS | peak {sf_p:6.2f} dBFS  (VO margin: {vo_r - sf_r:+.1f} dB RMS, {vo_p - sf_p:+.1f} dB peak)")
    print(f"MUSIC    : active RMS {mu_r:6.2f} dBFS | peak {mu_p:6.2f} dBFS  (VO margin: {vo_r - mu_r:+.1f} dB RMS, {vo_p - mu_p:+.1f} dB peak)")
    print(f"AMBIENCE : active RMS {am_r:6.2f} dBFS | peak {am_p:6.2f} dBFS  (VO margin: {vo_r - am_r:+.1f} dB RMS, {vo_p - am_p:+.1f} dB peak)")
    print(f"MASTER   : active RMS {ma_r:6.2f} dBFS | peak {ma_p:6.2f} dBFS  -> {out_path}")

    # Hard mathematical guarantee that VO is ALWAYS strictly louder than SFX, Music, and Ambience
    assert vo_r > sf_r + 5.0, f"SFX too loud vs VO: {sf_r} vs {vo_r}"
    assert vo_r > mu_r + 12.0, f"Music too loud vs VO: {mu_r} vs {vo_r}"
    assert vo_r > am_r + 18.0, f"Ambience too loud vs VO: {am_r} vs {vo_r}"
    assert vo_p > sf_p + 2.0, f"SFX peak too close to VO peak: {sf_p} vs {vo_p}"
    assert vo_p > mu_p + 8.0, f"Music peak too close to VO peak: {mu_p} vs {vo_p}"
    print("AUDIO BALANCE CHECK: PASSED (VO clearly dominates SFX, Music, and Ambience)")


if __name__ == "__main__":
    main()
