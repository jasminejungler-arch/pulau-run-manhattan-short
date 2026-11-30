import React from "react";
import { interpolate, staticFile, useCurrentFrame } from "remotion";
import { camTransform, CamState, Geo, H, project, toScreen, W } from "./geo";
import type { Highlight } from "./types";
import { SERIF } from "./fonts";

const OCEAN = "#3F697B";
const OCEAN_DEEP = "#294B5C";
const SHALLOW = "#85B1B8";
const LAND = "#D8C59B";
const BORDER = "#6E5B3E";

type Props = { geo: Geo; cam: CamState; highlights: { h: Highlight; t: number }[]; fps: number };

const regionMatches = (r: Geo["regions"][number], h: Highlight) => {
  const key = h.by ?? "NAME";
  const v = key === "SUBJECTO" ? r.subj : key === "PARTOF" ? r.partof : r.name;
  return h.match.some((m) => m.toLowerCase() === v.toLowerCase());
};

/** Subtle maritime graticule lines in map space covering the entire globe (Atlantic, Europe, America, Maluku). */
const GRAT_LONS = Array.from({ length: 25 }, (_, i) => -180 + i * 15);
const GRAT_LATS = Array.from({ length: 11 }, (_, i) => -60 + i * 15);

const CompassRose: React.FC<{ frame: number }> = ({ frame }) => {
  const wobble = Math.sin(frame * 0.04) * 2.5;
  return (
    <g transform={`translate(112 ${H - 125}) scale(0.78)`} opacity={0.44}>
      <circle r={68} fill="none" stroke="#F4EBD0" strokeWidth={2.5} strokeDasharray="6 6" />
      <circle r={54} fill="#1B3440" fillOpacity={0.35} stroke="#E8C66A" strokeWidth={2} />
      <g transform={`rotate(${wobble})`}>
        {/* 4 minor diagonal points */}
        {[45, 135, 225, 315].map((a) => (
          <polygon key={a} points="0,-40 8,-8 0,0 -8,-8" fill="#D2BE94" stroke="#182B34" strokeWidth={1.5} transform={`rotate(${a})`} />
        ))}
        {/* 4 cardinal points */}
        {[0, 90, 180, 270].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <polygon points="0,-60 11,-10 0,0" fill={a === 0 ? "#E85D4A" : "#F4EBD0"} stroke="#182B34" strokeWidth={1.8} />
            <polygon points="0,-60 -11,-10 0,0" fill={a === 0 ? "#A82820" : "#B8A57E"} stroke="#182B34" strokeWidth={1.8} />
          </g>
        ))}
        <circle r={7} fill="#E8C66A" stroke="#182B34" strokeWidth={2} />
      </g>
      <text y={-72} textAnchor="middle" fontFamily={SERIF} fontWeight={800} fontSize={22} fill="#F4EBD0">U</text>
      <text y={88} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={18} fill="#F4EBD0">S</text>
      <text x={78} y={6} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={18} fill="#F4EBD0">T</text>
      <text x={-78} y={6} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={18} fill="#F4EBD0">B</text>
    </g>
  );
};

export const MapLayer: React.FC<Props> = ({ geo, cam, highlights }) => {
  const frame = useCurrentFrame();
  const vx = cam.cx - W / 2 / cam.z;
  const vy = cam.cy - (H * 0.46) / cam.z;
  const vw = W / cam.z;
  const vh = H / cam.z;
  const reliefFreq = 0.16;

  const lit = highlights.map(({ h, t }) => {
    const regs = geo.regions.filter((r) => regionMatches(r, h));
    const appear = interpolate(t, [0, 0.45], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return { h, regs, appear, t };
  });

  // Gentle ocean ripple drift in screen space
  const waveShift = (frame * 0.7) % 180;

  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="ocean" cx="50%" cy="40%" r="76%">
          <stop offset="0%" stopColor="#588799" />
          <stop offset="62%" stopColor={OCEAN} />
          <stop offset="100%" stopColor={OCEAN_DEEP} />
        </radialGradient>
        <pattern id="territoryHatch" width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#ffffff" strokeOpacity={0.14} strokeWidth={1.6} />
        </pattern>
        <clipPath id="landClip" clipPathUnits="userSpaceOnUse">
          <path d={geo.landD} />
        </clipPath>
        {/* raised-relief hillshade: fractal noise lit from the north-west */}
        <filter id="relief" filterUnits="userSpaceOnUse" x={vx} y={vy} width={vw} height={vh} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={reliefFreq} numOctaves={4} seed={7} result="n" />
          <feDiffuseLighting in="n" surfaceScale={1.65 / Math.sqrt(cam.z)} lightingColor="#fff6e0" diffuseConstant={1.05} result="light0">
            <feDistantLight azimuth={225} elevation={46} />
          </feDiffuseLighting>
          <feComponentTransfer in="light0" result="light">
            <feFuncR type="linear" slope={0.34} intercept={0.72} />
            <feFuncG type="linear" slope={0.34} intercept={0.72} />
            <feFuncB type="linear" slope={0.34} intercept={0.72} />
          </feComponentTransfer>
          <feComposite in="light" in2="SourceGraphic" operator="in" result="lightIn" />
          <feBlend in="SourceGraphic" in2="lightIn" mode="multiply" />
        </filter>
        {/* screen-space coastal bathymetry glow + drop shadow so islands pop like carved wood/parchment */}
        <filter id="coast" x="-6%" y="-6%" width="112%" height="112%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation={5} result="d" />
          <feGaussianBlur in="d" stdDeviation={13} result="db" />
          <feFlood floodColor={SHALLOW} floodOpacity={0.62} />
          <feComposite in2="db" operator="in" result="halo" />
          <feGaussianBlur in="SourceAlpha" stdDeviation={6} result="sb" />
          <feOffset in="sb" dx={6} dy={10} result="so" />
          <feFlood floodColor="#0b1c24" floodOpacity={0.62} />
          <feComposite in2="so" operator="in" result="shadow" />
          <feMerge>
            <feMergeNode in="halo" />
            <feMergeNode in="shadow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={8} />
        </filter>
        <radialGradient id="vignette" cx="50%" cy="46%" r="72%">
          <stop offset="56%" stopColor="#08131a" stopOpacity={0} />
          <stop offset="100%" stopColor="#08131a" stopOpacity={0.44} />
        </radialGradient>
      </defs>

      <rect width={W} height={H} fill="url(#ocean)" />

      {/* Subtle animated ocean wave shimmer lines */}
      <g opacity={0.11} stroke="#d4edf4" strokeWidth={2.5} fill="none" strokeLinecap="round">
        {Array.from({ length: 11 }).map((_, row) => {
          const y = 110 + row * 170;
          const dir = row % 2 === 0 ? 1 : -1;
          const xOff = ((waveShift * dir + row * 73) % 180) - 180;
          return (
            <path
              key={row}
              d={`M ${xOff} ${y} ${Array.from({ length: 8 })
                .map((_, k) => `q 45 -9 90 0 q 45 9 90 0`)
                .join(" ")}`}
            />
          );
        })}
      </g>

      {/* Antique cartographic graticule lines in map space */}
      <g transform={camTransform(cam)} stroke="#efe5c8" strokeOpacity={0.14} strokeWidth={1.1} vectorEffect="non-scaling-stroke" fill="none">
        {GRAT_LONS.map((lon) => {
          const [x1, y1] = project([lon, -65]);
          const [x2, y2] = project([lon, 75]);
          return <line key={"lon" + lon} x1={x1} y1={y1} x2={x2} y2={y2} vectorEffect="non-scaling-stroke" />;
        })}
        {GRAT_LATS.map((lat) => {
          const [x1, y1] = project([-180, lat]);
          const [x2, y2] = project([180, lat]);
          return <line key={"lat" + lat} x1={x1} y1={y1} x2={x2} y2={y2} vectorEffect="non-scaling-stroke" />;
        })}
      </g>

      <g filter="url(#coast)">
        <g transform={camTransform(cam)}>
          <path d={geo.landD} fill={LAND} filter="url(#relief)" />
        </g>
      </g>

      <g transform={camTransform(cam)}>
        {/* territory fills, clipped to the real coastline */}
        <g clipPath="url(#landClip)">
          {lit.map(({ h, regs, appear }, i) => (
            <g key={i} opacity={appear}>
              <g filter="url(#relief)">
                {regs.map((r, j) => (
                  <path key={j} d={r.d} fill={h.fill} />
                ))}
              </g>
              {regs.map((r, j) => (
                <path key={"h" + j} d={r.d} fill="url(#territoryHatch)" />
              ))}
            </g>
          ))}
        </g>
        {/* all borders of the era, thin */}
        <g fill="none" stroke={BORDER} strokeOpacity={0.5} strokeWidth={1.3} vectorEffect="non-scaling-stroke" clipPath="url(#landClip)">
          {geo.regions.map((r, i) => (
            <path key={i} d={r.d} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        {/* coastline */}
        <path d={geo.landD} fill="none" stroke="#362C1E" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
        {/* highlighted territories: bold black outline + golden arrival pulse */}
        {lit.map(({ h, regs, appear, t }, i) => {
          const flash = h.pulse === false ? 0 : interpolate(t, [0.05, 0.35, 1.0], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <g key={i} clipPath="url(#landClip)" opacity={appear}>
              {flash > 0 &&
                regs.map((r, j) => (
                  <path key={"f" + j} d={r.d} fill="none" stroke="#FFF2B2" strokeOpacity={flash} strokeWidth={16} vectorEffect="non-scaling-stroke" filter="url(#glow)" />
                ))}
              {regs.map((r, j) => (
                <path key={j} d={r.d} fill="none" stroke="#161412" strokeWidth={4} vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          );
        })}
      </g>

      <rect width={W} height={H} fill="url(#vignette)" pointerEvents="none" />
      <CompassRose frame={frame} />

      {/* Documentary vintage cartography double frame */}
      <rect x={18} y={18} width={W - 36} height={H - 36} fill="none" stroke="#EFE2BE" strokeOpacity={0.28} strokeWidth={2.5} rx={6} />
      <rect x={26} y={26} width={W - 52} height={H - 52} fill="none" stroke="#EFE2BE" strokeOpacity={0.14} strokeWidth={1.2} rx={4} />
    </svg>
  );
};

/** Country labels + flags, drawn ABOVE characters and props so they are never hidden. */
export const MapLabels: React.FC<Props> = ({ geo, cam, highlights }) => {
  const lit = highlights.map(({ h, t }) => {
    const regs = geo.regions.filter((r) => regionMatches(r, h));
    const appear = interpolate(t, [0, 0.45], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return { h, regs, appear, t };
  });
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      {lit.map(({ h, regs, appear, t }, i) => {
        if (!h.label || regs.length === 0) return null;
        let p: [number, number];
        if (h.labelAt) {
          p = toScreen(cam, project(h.labelAt));
        } else {
          const big = regs.reduce((a, b) => (b.d.length > a.d.length ? b : a));
          p = toScreen(cam, big.centroid);
        }
        const s = interpolate(t, [0.12, 0.38, 0.55], [0.55, 1.1, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const size = h.labelSize ?? 48;
        const flagW = size * 1.15;
        const flagH = flagW * 0.74;
        return (
          <g key={i} transform={`translate(${p[0]} ${p[1]}) scale(${s})`} opacity={appear}>
            {h.flag && (
              <g transform={`translate(${-flagW / 2} ${-size * 1.98})`}>
                <rect x={-2} y={2} width={flagW + 8} height={flagH + 8} rx={7} fill="#000" opacity={0.35} />
                <rect x={-4} y={-4} width={flagW + 8} height={flagH + 8} rx={6} fill="#fff7e2" stroke="#161412" strokeWidth={3.5} />
                <image href={staticFile(`flags/${h.flag}.svg`)} width={flagW} height={flagH} preserveAspectRatio="none" />
              </g>
            )}
            <text y={5} textAnchor="middle" fontFamily={SERIF} fontWeight={800} fontSize={size} fill="#000" opacity={0.38}>
              {h.label}
            </text>
            <text textAnchor="middle" fontFamily={SERIF} fontWeight={800} fontSize={size} fill="#FFFDF5" stroke="#141414" strokeWidth={size * 0.17} paintOrder="stroke" strokeLinejoin="round">
              {h.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
