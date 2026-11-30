import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Chibi } from "./Chibi";
import { DISPLAY, SERIF } from "./fonts";
import { cameraAt, CamState, geoToScreen, H, project, toScreen, useGeo, W } from "./geo";
import { MapLabels, MapLayer } from "./MapLayer";
import { AttackArrow, autoControl, Bubble, Icon, qPoint, qTangent, Ship } from "./Props";
import { SceneBg } from "./SceneBg";
import type { Beat, CharacterInBeat, Highlight, LonLat, Story } from "./types";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const CH_SCALE_MAP = 0.60;
const CH_SCALE_SCENE = 1.38;

const beatAt = (beats: Beat[], t: number) => {
  let i = beats.findIndex((b) => t >= b.start && t < b.end);
  if (i < 0) i = t < (beats[0]?.start ?? 0) ? 0 : beats.length - 1;
  return i;
};

/** Highlights persist from beat to beat until a beat sets clearHighlights. */
const activeHighlights = (beats: Beat[], idx: number, t: number) => {
  const map = new Map<string, { h: Highlight; t0: number }>();
  for (let i = 0; i <= idx; i++) {
    const b = beats[i] as Beat & { clearHighlights?: boolean | string[] };
    if (b.clearHighlights === true) map.clear();
    if (Array.isArray(b.clearHighlights)) b.clearHighlights.forEach((k) => map.delete(k));
    for (const h of b.highlights ?? []) {
      const key = h.match.join("|");
      const prev = map.get(key);
      const t0 = b.start + (h.t ?? 0);
      map.set(key, { h, t0: prev && prev.h.fill === h.fill ? prev.t0 : t0 });
    }
  }
  return [...map.values()].map(({ h, t0 }) => ({ h, t: t - t0 })).filter((x) => x.t >= 0);
};

const prevMapCamera = (beats: Beat[], idx: number) => {
  for (let i = idx - 1; i >= 0; i--) if ((beats[i].mode ?? "map") === "map" && beats[i].camera) return beats[i].camera;
  return undefined;
};

const CharacterView: React.FC<{
  c: CharacterInBeat;
  story: Story;
  beat: Beat;
  prevBeat?: Beat;
  nextBeat?: Beat;
  tIn: number;
  cam?: CamState;
  scene: boolean;
}> = ({ c, story, beat, prevBeat, nextBeat, tIn, cam, scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const member = story.cast[c.id];
  if (!member) return null;
  const carried = prevBeat?.characters?.find((p) => p.id === c.id) && (prevBeat?.mode ?? "map") === (beat.mode ?? "map");
  const enter = c.enter ?? 0;
  if (tIn < enter) return null;
  const popF = (tIn - enter) * fps;
  const pop = carried && c.enter === undefined ? 1 : spring({ frame: popF, fps, config: { damping: 9, stiffness: 175, mass: 0.58 } });
  const len = beat.end - beat.start;
  const staysNext = nextBeat?.characters?.some((n) => n.id === c.id) && (nextBeat?.mode ?? "map") === (beat.mode ?? "map");
  const autoExit = !staysNext && (beat.mode ?? "map") === "map" ? interpolate(tIn, [len - 0.22, len], [1, 0], clamp) : 1;
  const exitS = (c.exit !== undefined ? interpolate(tIn, [c.exit, c.exit + 0.25], [1, 0], clamp) : 1) * autoExit;
  if (exitS <= 0) return null;

  const toXY = (p: number[] | undefined): [number, number] => {
    if (scene) return [((p?.[0] ?? 0.5) as number) * W, ((p?.[1] ?? 0.8) as number) * H];
    return cam ? geoToScreen(cam, (p ?? [0, 0]) as LonLat) : [W / 2, H / 2];
  };
  const startP = scene ? [c.x ?? 0.5, c.y ?? 0.8] : c.at;
  let [x, y] = toXY(startP);
  let hopY = 0;
  let tilt = 0;
  if (c.moveTo) {
    const ms = c.moveStart ?? 0.3;
    const me = c.moveEnd ?? ms + 1.4;
    const mp = easeIO(interpolate(tIn, [ms, me], [0, 1], clamp));
    const [x2, y2] = toXY(c.moveTo as number[]);
    x += (x2 - x) * mp;
    y += (y2 - y) * mp;
    if ((c.hop ?? true) && mp > 0 && mp < 1) {
      hopY = -Math.abs(Math.sin((tIn - ms) * Math.PI * 3.4)) * 36;
      tilt = Math.sin((tIn - ms) * Math.PI * 3.4) * 5;
    }
  }
  let pose = c.pose ?? "idle";
  let expr = c.expr ?? "smile";
  let hold = c.hold ?? "none";
  let face = c.face ?? "right";
  for (const k of c.poseAt ?? []) {
    if (tIn >= k.t) {
      pose = k.pose ?? pose;
      expr = k.expr ?? expr;
      hold = k.hold ?? hold;
      face = k.face ?? face;
    }
  }
  const base = (scene ? CH_SCALE_SCENE : CH_SCALE_MAP) * (c.size ?? 1);
  const idle = Math.sin(frame * 0.13 + x * 0.01) * 0.014;
  const fallA = c.fall !== undefined ? interpolate(tIn, [c.fall, c.fall + 0.42], [0, 92], { ...clamp, easing: (q) => q * q }) : 0;
  const s = base * pop * exitS;
  const headTop = y - 335 * s;
  const b = c.bubble;
  const bubbleS = b ? spring({ frame: (tIn - b.t) * fps, fps, config: { damping: 10, stiffness: 185 } }) * interpolate(tIn, [b.t + (b.dur ?? 2.2), b.t + (b.dur ?? 2.2) + 0.25], [1, 0], clamp) : 0;
  return (
    <g>
      <g transform={`translate(${x} ${y + hopY}) rotate(${fallA * (face === "left" ? -1 : 1) + tilt}) scale(${s * (1 - idle * 0.4)} ${s * (1 + idle)}) translate(-120 -318)`}>
        <Chibi costume={member.costume} pose={pose} expr={expr} face={face} hold={hold} holdFlag={c.holdFlag} tint={c.tint} bandage={c.bandage} frame={frame} />
      </g>
      {b && tIn >= b.t && bubbleS > 0.01 && (
        <g transform={`translate(${Math.min(W - 210, Math.max(210, x + (face === "left" ? -42 : 42)))} ${Math.max(150, headTop - 28)})`}>
          <Bubble text={b.text} style={b.style} s={bubbleS} />
        </g>
      )}
    </g>
  );
};

const RouteView: React.FC<{ r: NonNullable<Beat["routes"]>[number]; tIn: number; cam: CamState; frame: number }> = ({ r, tIn, cam, frame }) => {
  const a = toScreen(cam, project(r.from));
  const b = toScreen(cam, project(r.to));
  const c = r.via ? toScreen(cam, project(r.via)) : autoControl(a, b, r.kind === "ship" ? -0.22 : 0.2);
  const t0 = r.t0 ?? 0.3;
  const t1 = r.t1 ?? t0 + 2.2;
  const p = easeIO(interpolate(tIn, [t0, t1], [0, 1], clamp));
  if (p <= 0) return null;
  const path = `M ${a[0]} ${a[1]} Q ${c[0]} ${c[1]} ${b[0]} ${b[1]}`;
  const color = r.color ?? (r.kind === "attack" ? "#c62828" : r.kind === "trade" ? "#e0a820" : "#f4f1e8");
  const count = r.count ?? 1;
  return (
    <g>
      {r.kind === "attack" ? (
        <AttackArrow a={a} c={c} b={b} p={p} color={color} width={36} />
      ) : (
        <g>
          <path d={path} fill="none" stroke="#161616" strokeWidth={13} strokeDasharray="18 14" strokeLinecap="round" strokeDashoffset={-frame * 1.4} opacity={0.45 * Math.min(1, p * 3)} />
          <path d={path} fill="none" stroke={color} strokeWidth={7} strokeDasharray="18 14" strokeLinecap="round" strokeDashoffset={-frame * 1.4} opacity={Math.min(1, p * 3)} />
          {r.kind === "ship" &&
            Array.from({ length: count }).map((_, k) => {
              const tp = Math.max(0, Math.min(1, p - k * 0.085));
              if (tp <= 0.01) return null;
              const [sx, sy] = qPoint(a, c, b, tp);
              const flip = Math.cos(qTangent(a, c, b, tp)) < 0 ? -1 : 1;
              return (
                <g key={k} transform={`translate(${sx} ${sy + (k % 2 ? 22 : -14)}) scale(${flip * 0.78} 0.78)`}>
                  <Ship flag={r.sailFlag} frame={frame + k * 9} />
                </g>
              );
            })}
        </g>
      )}
      {r.label && p > 0.45 && (
        <g opacity={interpolate(p, [0.45, 0.7], [0, 1], clamp)}>
          <text x={(a[0] + b[0]) / 2 + 125} y={(a[1] + b[1]) / 2} textAnchor="start" fontFamily={SERIF} fontStyle="italic" fontWeight={800} fontSize={38} fill="#FFF8DC" stroke="#141414" strokeWidth={8} paintOrder="stroke">
            {r.label}
          </text>
        </g>
      )}
    </g>
  );
};

const Captions: React.FC<{ story: Story; t: number }> = ({ story, t }) => {
  const words = story.words ?? [];
  if (!words.length || story.showCaptions === false) return null;
  const chunks: { ws: typeof words; start: number; end: number }[] = [];
  let cur: typeof words = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const pause = next ? next.start - w.end > 0.25 : true;
    const chars = cur.reduce((n, x) => n + x.w.length + 1, 0);
    if (cur.length >= 3 || (cur.length >= 2 && chars >= 17) || pause || /[.,!?;:]$/.test(w.w)) {
      chunks.push({ ws: cur, start: cur[0].start, end: next ? Math.min(next.start, w.end + 0.4) : w.end + 0.5 });
      cur = [];
    }
  });
  const ch = chunks.find((c) => t >= c.start && t < c.end);
  if (!ch) return null;
  const pop = interpolate(t - ch.start, [0, 0.07, 0.14], [0.88, 1.05, 1], clamp);
  const totalChars = ch.ws.reduce((n, x) => n + x.w.length + 1, 0);
  const fontSize = Math.min(84, Math.max(62, Math.floor(1440 / Math.max(16, totalChars))));
  return (
    <div style={{ position: "absolute", left: 56, right: 56, top: H * 0.785, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 20, rowGap: 6, textAlign: "center", transform: `scale(${pop})` }}>
      {ch.ws.map((w, i) => {
        const active = w === [...ch.ws].reverse().find((q) => t >= q.start);
        return (
          <span
            key={i}
            style={{
              fontFamily: DISPLAY,
              fontSize,
              textTransform: "uppercase",
              color: active ? "#FFE14D" : "#FFFDF6",
              WebkitTextStroke: "13px #111",
              paintOrder: "stroke",
              letterSpacing: 1,
              lineHeight: 1.06,
              textShadow: "0 9px 0 rgba(0,0,0,0.42)",
              transform: active ? "scale(1.06)" : "scale(1)",
              display: "inline-block",
            }}
          >
            {w.w.replace(/[.,!?;:"]/g, "")}
          </span>
        );
      })}
    </div>
  );
};

export const MapVideo: React.FC<{ story: Story }> = ({ story }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const geo = useGeo(story.basemap);
  const beats = story.beats;
  const idx = beatAt(beats, t);
  const beat = beats[idx];
  const prevBeat = beats[idx - 1];
  const tIn = t - beat.start;
  const len = beat.end - beat.start;
  const mode = beat.mode ?? "map";
  const modeChanged = prevBeat && (prevBeat.mode ?? "map") !== mode;

  let cam: CamState | undefined;
  if (mode === "map" && geo) {
    const camDef = beat.camera ?? prevMapCamera(beats, idx) ?? { center: [0, 20] as LonLat, zoom: 1 };
    cam = cameraAt(modeChanged ? undefined : prevMapCamera(beats, idx), camDef, tIn, len, frame);
  }
  const flash = modeChanged ? interpolate(tIn, [0, 0.1], [0.65, 0], clamp) : 0;
  const yearS = beat.year ? spring({ frame: tIn * fps, fps, config: { damping: 11, stiffness: 145 } }) * interpolate(tIn, [1.8, 2.2], [1, 0], clamp) : 0;
  const badgeS = beat.dateBadge ? spring({ frame: tIn * fps, fps, config: { damping: 14, stiffness: 160 } }) : 0;
  const rewindOn = beat.rewind && tIn > len - 0.85;

  return (
    <AbsoluteFill style={{ backgroundColor: "#294B5C", overflow: "hidden" }}>
      {mode === "map" && geo && cam && <MapLayer geo={geo} cam={cam} highlights={activeHighlights(beats, idx, t)} fps={fps} />}
      {mode === "scene" && <SceneBg env={beat.env ?? "field"} t={tIn} bgImage={beat.bgImage} />}
      {mode === "card" && (
        <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #efe2c0, #c9b48a)", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 120, color: "#1d1d1d", textAlign: "center", padding: 80, lineHeight: 1.05, transform: `scale(${spring({ frame: tIn * fps, fps, config: { damping: 12 } })})` }}>{beat.title}</div>
          {beat.subtitle && <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 56, color: "#4a3a22" }}>{beat.subtitle}</div>}
        </AbsoluteFill>
      )}

      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {cam && (beat.routes ?? []).map((r, i) => <RouteView key={i} r={r} tIn={tIn} cam={cam!} frame={frame} />)}
        {cam &&
          (beat.pins ?? []).map((p, i) => {
            if (tIn < (p.t ?? 0)) return null;
            const [x, y] = geoToScreen(cam!, p.at);
            const s = spring({ frame: (tIn - (p.t ?? 0)) * fps, fps, config: { damping: 9, stiffness: 185 } }) * (p.size ?? 1);
            const side = p.labelSide ?? "right";
            const lx = side === "right" ? 64 : side === "left" ? -64 : 0;
            const ly = side === "top" ? -138 : side === "bottom" ? 56 : -24;
            return (
              <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
                {p.icon ? <g transform="scale(0.82)"><Icon icon={p.icon} frame={frame} /></g> : <circle r={15} fill="#FFE14D" stroke="#161616" strokeWidth={5} />}
                {p.label && (
                  <text x={lx} y={ly} textAnchor={side === "right" ? "start" : side === "left" ? "end" : "middle"} fontFamily={SERIF} fontWeight={800} fontSize={38} fill="#FFFDF5" stroke="#161616" strokeWidth={8} paintOrder="stroke">
                    {p.label}
                  </text>
                )}
              </g>
            );
          })}
        {(beat.props ?? []).map((pr, i) => {
          if (tIn < (pr.t ?? 0)) return null;
          let [x, y] = mode === "map" && cam && pr.at ? geoToScreen(cam, pr.at) : [(pr.x ?? 0.5) * W, (pr.y ?? 0.7) * H];
          if (pr.moveTo) {
            const mp = easeIO(interpolate(tIn, [pr.moveStart ?? 0.3, pr.moveEnd ?? 1.5], [0, 1], clamp));
            const [x2, y2] = mode === "map" && cam ? geoToScreen(cam, pr.moveTo as LonLat) : [(pr.moveTo[0] as number) * W, (pr.moveTo[1] as number) * H];
            x += (x2 - x) * mp;
            y += (y2 - y) * mp;
          }
          const s = spring({ frame: (tIn - (pr.t ?? 0)) * fps, fps, config: { damping: 9, stiffness: 180 } }) * (pr.size ?? 1) * (mode === "scene" ? 1.55 : 1);
          const n = pr.count ?? 1;
          return (
            <g key={i}>
              {Array.from({ length: n }).map((_, k) => {
                const ox = n > 1 ? ((k % 4) - 1.5) * 70 : 0;
                const oy = n > 1 ? Math.floor(k / 4) * 50 : 0;
                const ks = n > 1 ? spring({ frame: (tIn - (pr.t ?? 0)) * fps - k * 3, fps, config: { damping: 9 } }) : 1;
                return (
                  <g key={k} transform={`translate(${x + ox * s} ${y + oy * s}) scale(${s * ks})`}>
                    <Icon icon={pr.icon} frame={frame} />
                  </g>
                );
              })}
              {pr.label && (
                <text x={x} y={y + 64 * s} textAnchor="middle" fontFamily={SERIF} fontWeight={900} fontSize={54} fill="#FFE14D" stroke="#161616" strokeWidth={10} paintOrder="stroke">
                  {pr.label}
                </text>
              )}
            </g>
          );
        })}
        {[...(beat.characters ?? [])]
          .sort((a, b) => (a.y ?? 0) - (b.y ?? 0))
          .map((c, i) => (
            <CharacterView key={c.id + i} c={c} story={story} beat={beat} prevBeat={prevBeat} nextBeat={beats[idx + 1]} tIn={tIn} cam={cam} scene={mode === "scene"} />
          ))}
        {beat.callout && tIn >= (beat.callout.t ?? 0) && (() => {
          const co = beat.callout!;
          const [px, py] = co.at && cam ? geoToScreen(cam, co.at) : [(co.x ?? 0.5) * W, (co.y ?? 0.4) * H];
          const s = spring({ frame: (tIn - (co.t ?? 0)) * fps, fps, config: { damping: 11 } });
          const bx = Math.min(W - 220, Math.max(220, px));
          const dy = co.dy ?? -220;
          const by = Math.min(H * 0.68, Math.max(190, py + dy));
          const above = by < py;
          return (
            <g opacity={s}>
              <path
                d={`M ${bx} ${above ? by + 10 : by - 70} Q ${bx + 50} ${(by + py) / 2} ${px} ${py + (above ? -24 : 24)}`}
                fill="none"
                stroke="#FFE14D"
                strokeWidth={8}
                strokeLinecap="round"
              />
              <g transform={`translate(${bx} ${by}) scale(${s})`}>
                <Bubble text={co.text} style="badge" s={1} />
              </g>
            </g>
          );
        })()}
      </svg>

      {mode === "map" && geo && cam && <MapLabels geo={geo} cam={cam} highlights={activeHighlights(beats, idx, t)} fps={fps} />}

      {/* Documentary era / location ribbon badge (top-left) */}
      {beat.dateBadge && (
        <div
          style={{
            position: "absolute",
            top: 56,
            left: 52,
            background: "linear-gradient(135deg, rgba(24,22,20,0.88), rgba(44,32,22,0.86))",
            border: "3.5px solid #E8B838",
            borderRadius: 12,
            padding: "12px 26px",
            fontFamily: SERIF,
            fontWeight: 800,
            fontSize: 32,
            letterSpacing: 1.5,
            color: "#FFF4D2",
            boxShadow: "0 8px 18px rgba(0,0,0,0.42)",
            transform: `translateY(${(1 - badgeS) * -28}px)`,
            opacity: badgeS,
          }}
        >
          {beat.dateBadge}
        </div>
      )}

      {beat.year && yearS > 0.01 && (
        <AbsoluteFill style={{ alignItems: "center", top: H * 0.11, height: 260 }}>
          <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 205, color: "rgba(255,252,240,0.95)", WebkitTextStroke: "7px #161616", transform: `scale(${yearS})`, textShadow: "0 12px 0 rgba(0,0,0,0.34)" }}>{beat.year}</div>
        </AbsoluteFill>
      )}

      <Captions story={story} t={t} />

      {rewindOn && (
        <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0 3px, rgba(0,0,0,0.12) 3px 7px)", mixBlendMode: "screen" }}>
          <div style={{ position: "absolute", top: 130, left: 70, fontFamily: DISPLAY, fontSize: 108, color: "#fff", textShadow: "4px 0 #ff2a6d, -4px 0 #05d9e8", opacity: frame % 10 < 6 ? 1 : 0.5 }}>◀◀ REWIND</div>
        </AbsoluteFill>
      )}
      {flash > 0 && <AbsoluteFill style={{ backgroundColor: "#fff8e6", opacity: flash }} />}

      {/* Use studio pre-mastered audio mix (VO king + sidechain-ducked BGM + ambience + capped SFX) when available */}
      {story.masterAudio ? (
        <Audio src={staticFile(story.masterAudio)} volume={1} />
      ) : (
        <>
          {story.voice && <Audio src={staticFile(story.voice)} volume={story.voiceGain ?? 1} />}
          {story.music && <Audio src={staticFile(story.music)} volume={story.musicGain ?? 0.1} loop />}
          {(story.sfx ?? []).map((s, i) => (
            <Sequence key={i} from={Math.round(s.t * fps)} layout="none">
              <Audio src={staticFile(`sfx/${s.file}`)} volume={Math.min(0.32, s.gain ?? 0.25)} />
            </Sequence>
          ))}
        </>
      )}
    </AbsoluteFill>
  );
};
