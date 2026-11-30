import React from "react";
import { Img, staticFile } from "remotion";
import { H, W } from "./geo";
import type { Beat } from "./types";

const INK = "#161616";

type Env = NonNullable<Beat["env"]>;
const PAL: Record<Env, { sky: [string, string]; far: string; mid: string; ground: string; groundDark: string }> = {
  desert: { sky: ["#8fc7e8", "#f6dcaa"], far: "#e0b878", mid: "#d6a35c", ground: "#e8c27e", groundDark: "#c99a55" },
  field: { sky: ["#72b6e6", "#dff0f7"], far: "#86ae72", mid: "#5e9144", ground: "#82b058", groundDark: "#5c863a" },
  beach: { sky: ["#64b2e6", "#e4f4fb"], far: "#3d8fb0", mid: "#55a8c4", ground: "#eed9a4", groundDark: "#d4bb80" },
  sea: { sky: ["#5d9dd0", "#d7ecf6"], far: "#2b688a", mid: "#357a9e", ground: "#2c7498", groundDark: "#1f5672" },
  snow: { sky: ["#a8c4dc", "#eef3f7"], far: "#c9d6e2", mid: "#dfe7ee", ground: "#f3f6f9", groundDark: "#cfdae4" },
  palace: { sky: ["#b98245", "#e2bd7e"], far: "#9a6632", mid: "#7c4c22", ground: "#8b5a2b", groundDark: "#5c3918" },
  pendopo: { sky: ["#5c341d", "#9e6a3a"], far: "#6e4226", mid: "#522e18", ground: "#9e7b52", groundDark: "#6e5130" },
  yuan_hall: { sky: ["#4c1215", "#7a1d1f"], far: "#5a1417", mid: "#8c1e22", ground: "#4a1719", groundDark: "#2d0c0e" },
  banda_island: { sky: ["#4ca8db", "#d8f2f5"], far: "#2d7c8e", mid: "#2b6b3e", ground: "#5c8c3c", groundDark: "#386024" },
  manhattan_colonial: { sky: ["#6fa9d4", "#e6dec8"], far: "#4e7a96", mid: "#8c6d4e", ground: "#8f7a5a", groundDark: "#64533a" },
  manhattan_modern: { sky: ["#16223d", "#c86d44"], far: "#233354", mid: "#1c2a44", ground: "#22304a", groundDark: "#10192b" },
  treaty_hall: { sky: ["#4a3220", "#7c5838"], far: "#5a3c24", mid: "#422b18", ground: "#6e4c2e", groundDark: "#452d18" },
  dark_banda: { sky: ["#182230", "#4a535e"], far: "#232e3c", mid: "#1f3028", ground: "#354032", groundDark: "#1c241c" },
  throne: { sky: ["#541f1f", "#8a4232"], far: "#662828", mid: "#7a3630", ground: "#781f24", groundDark: "#4e1216" },
  battlefield: { sky: ["#6e5c52", "#d6a772"], far: "#786250", mid: "#5e4b3c", ground: "#8c6d49", groundDark: "#5c452b" },
  city: { sky: ["#80bbe3", "#e8f2f6"], far: "#b9b2a2", mid: "#a79b86", ground: "#b8a88a", groundDark: "#968568" },
  forest: { sky: ["#6aaad6", "#d2ead2"], far: "#3f6f46", mid: "#2d5a34", ground: "#4f7e34", groundDark: "#325720" },
  night: { sky: ["#0c1933", "#243963"], far: "#192848", mid: "#213358", ground: "#293954", groundDark: "#1a253a" },
  tent: { sky: ["#c9ad7a", "#e8d2a2"], far: "#b8975e", mid: "#a8874e", ground: "#8a6a3e", groundDark: "#6e532e" },
};

/** Pro layered ground-level diorama with atmospheric depth, parallax silhouettes, lighting shafts & floating particles. */
export const SceneBg: React.FC<{ env: Env; t: number; bgImage?: string }> = ({ env, t, bgImage }) => {
  const p = PAL[env];
  const groundY = H * 0.61;
  const far = -t * 7;
  const mid = -t * 16;
  const fg = -t * 28;

  if (bgImage) {
    return (
      <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
        <Img
          src={staticFile(bgImage)}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(3px) saturate(1.06)", transform: `scale(${1.08 + t * 0.008})` }}
        />
      </div>
    );
  }

  const interior = env === "palace" || env === "pendopo" || env === "yuan_hall" || env === "treaty_hall" || env === "throne" || env === "tent";
  const isJavaneseHall = env === "pendopo" || env === "palace";
  const isYuanHall = env === "yuan_hall";
  const isTreatyHall = env === "treaty_hall";

  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.sky[0]} />
          <stop offset="100%" stopColor={p.sky[1]} />
        </linearGradient>
        <linearGradient id="grd" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.ground} />
          <stop offset="100%" stopColor={p.groundDark} />
        </linearGradient>
        <linearGradient id="sunbeam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff3c4" stopOpacity={0.28} />
          <stop offset="100%" stopColor="#fff3c4" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="sceneVignette" cx="50%" cy="48%" r="74%">
          <stop offset="55%" stopColor="#000" stopOpacity={0} />
          <stop offset="100%" stopColor="#000" stopOpacity={0.38} />
        </radialGradient>
        <filter id="soft">
          <feGaussianBlur stdDeviation={2.8} />
        </filter>
        <filter id="farBlur">
          <feGaussianBlur stdDeviation={5} />
        </filter>
      </defs>

      <rect width={W} height={H} fill="url(#sky)" />

      {/* Sky details for exteriors */}
      {!interior && (
        <g>
          {/* Glowing sun / moon */}
          <circle cx={W * 0.78} cy={H * 0.16} r={140} fill={env === "battlefield" ? "#ffad5c" : "#fff7cc"} opacity={0.18} />
          <circle cx={W * 0.78} cy={H * 0.16} r={env === "night" ? 56 : 78} fill={env === "night" ? "#f4f1d0" : "#fff6c8"} opacity={0.92} />
          {/* Drifting stylized clouds */}
          {env !== "night" &&
            [0, 1, 2].map((i) => {
              const cx = ((i * 420 + t * (12 + i * 4)) % (W + 360)) - 180;
              const cy = 190 + i * 115;
              return (
                <g key={i} transform={`translate(${cx} ${cy})`} opacity={env === "battlefield" ? 0.35 : 0.65} fill={env === "battlefield" ? "#d6b898" : "#fffef8"}>
                  <ellipse cx={0} cy={0} rx={110} ry={34} />
                  <ellipse cx={-48} cy={8} rx={70} ry={26} />
                  <ellipse cx={54} cy={10} rx={68} ry={24} />
                </g>
              );
            })}
        </g>
      )}

      {/* === JAVANESE PENDOPO / SINGASARI PALACE === */}
      {isJavaneseHall && (
        <g>
          {/* Warm tropical garden glimpse behind open pendopo */}
          <rect x={0} y={H * 0.18} width={W} height={groundY - H * 0.18} fill="#79a86b" opacity={0.32} />
          {/* Distant Mount Arjuno silhouette */}
          <path d={`M -40 ${groundY} L ${W * 0.28 + far} ${H * 0.34} L ${W * 0.62 + far} ${groundY} Z`} fill="#49684c" opacity={0.35} filter="url(#farBlur)" />
          {/* Ornate tiered Javanese wooden roof beams (Joglo / Pendopo) */}
          <rect x={0} y={0} width={W} height={H * 0.19} fill="#462512" />
          <path d={`M 0 ${H * 0.19} L ${W} ${H * 0.19}`} stroke="#D8A63A" strokeWidth={10} />
          <path d={`M 0 ${H * 0.21} L ${W} ${H * 0.21}`} stroke="#2C1508" strokeWidth={6} />
          {/* Carved teakwood pillars (Soko Guru) with gold collars */}
          {[140, 440, 740, 1020].map((px, i) => (
            <g key={i} transform={`translate(${px + far * 0.6} 0)`}>
              <rect x={-34} y={H * 0.19} width={68} height={groundY - H * 0.19} fill="#5C3218" stroke="#2A150A" strokeWidth={4} />
              <rect x={-26} y={H * 0.19} width={14} height={groundY - H * 0.19} fill="#7B4828" opacity={0.5} />
              {/* Gold ornamental rings */}
              <rect x={-42} y={H * 0.21} width={84} height={24} rx={5} fill="#D8A63A" stroke="#2A150A" strokeWidth={3} />
              <rect x={-44} y={groundY - 46} width={88} height={46} rx={4} fill="#827058" stroke="#2A150A" strokeWidth={4} />
            </g>
          ))}
          {/* Swaying brass oil lamps (lampu pendopo) */}
          {[W * 0.28, W * 0.72].map((lx, i) => {
            const swing = Math.sin(t * 1.6 + i * 1.8) * 3.5;
            return (
              <g key={i} transform={`translate(${lx} ${H * 0.19}) rotate(${swing})`}>
                <line x1={0} y1={0} x2={0} y2={135} stroke="#2A150A" strokeWidth={5} />
                <circle cx={0} cy={148} r={54} fill="#ffdf7a" opacity={0.22} />
                <path d="M -26 135 L 26 135 L 18 160 L -18 160 Z" fill="#D8A63A" stroke={INK} strokeWidth={4} />
                <ellipse cx={0} cy={135} rx={28} ry={8} fill="#F2C94C" stroke={INK} strokeWidth={3} />
              </g>
            );
          })}
          {/* Diagonal warm sunbeams */}
          <polygon points={`180,${H * 0.19} 360,${H * 0.19} 580,${groundY} 320,${groundY}`} fill="url(#sunbeam)" />
          <polygon points={`660,${H * 0.19} 840,${H * 0.19} 1020,${groundY} 790,${groundY}`} fill="url(#sunbeam)" />
          {/* Royal Singasari carved throne backdrop */}
          <g transform={`translate(${W * 0.30} ${groundY})`}>
            <path d="M -110 0 L -110 -330 Q 0 -410 110 -330 L 110 0 Z" fill="#2A3478" stroke="#D8A63A" strokeWidth={8} />
            <circle cx={0} cy={-260} r={42} fill="#F4C430" opacity={0.85} />
          </g>
        </g>
      )}

      {/* === YUAN IMPERIAL HALL (KUBILAI KHAN) === */}
      {isYuanHall && (
        <g>
          {/* Deep crimson hall wall + imperial gold screen */}
          <rect x={0} y={0} width={W} height={groundY} fill="#5C1317" />
          {/* Imperial dragon-gold circular screen behind Kublai */}
          <circle cx={W * 0.5} cy={H * 0.45} r={250} fill="#8C1D22" stroke="#E8B838" strokeWidth={12} />
          <circle cx={W * 0.5} cy={H * 0.45} r={210} fill="none" stroke="#E8B838" strokeWidth={4} strokeDasharray="16 10" />
          {/* Crimson lacquered pillars */}
          {[120, W - 120].map((px, i) => (
            <g key={i} transform={`translate(${px} 0)`}>
              <rect x={-48} y={0} width={96} height={groundY} fill="#9C1C22" stroke="#2C080A" strokeWidth={5} />
              <rect x={-32} y={0} width={18} height={groundY} fill="#C63238" opacity={0.5} />
              <rect x={-56} y={H * 0.14} width={112} height={26} fill="#E8B838" stroke="#2C080A" strokeWidth={4} />
              <rect x={-56} y={groundY - 52} width={112} height={52} fill="#C9A258" stroke="#2C080A" strokeWidth={4} />
            </g>
          ))}
          {/* Hanging crimson imperial banners */}
          {[280, W - 280].map((bx, i) => (
            <g key={i} transform={`translate(${bx} 0)`}>
              <rect x={-36} y={0} width={72} height={340} fill="#B82025" stroke="#E8B838" strokeWidth={5} />
              <polygon points="-36,340 0,390 36,340" fill="#B82025" stroke="#E8B838" strokeWidth={5} />
              <circle cx={0} cy={170} r={22} fill="#E8B838" />
            </g>
          ))}
          {/* Dramatic rising glowing embers */}
          {Array.from({ length: 16 }).map((_, i) => {
            const ex = ((i * 193 + t * (28 + (i % 4) * 10)) % W);
            const ey = groundY - (((t * (75 + (i % 5) * 20) + i * 87) % (groundY * 0.85)));
            return <circle key={i} cx={ex} cy={ey} r={3 + (i % 4)} fill="#ffbf47" opacity={0.75} />;
          })}
        </g>
      )}

      {/* === GENERIC THRONE / TENT === */}
      {(env === "throne" || env === "tent") && (
        <g filter="url(#soft)">
          <rect x={0} y={0} width={W} height={groundY} fill={p.far} />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`translate(${((i * 280 + far) % (W + 280)) - 140} 0)`}>
              <rect x={-40} y={H * 0.08} width={80} height={groundY - H * 0.08} fill={p.mid} stroke="#00000033" strokeWidth={4} />
              <rect x={-56} y={H * 0.06} width={112} height={30} fill={p.mid} />
            </g>
          ))}
          {env === "throne" && (
            <g transform={`translate(${W / 2} ${groundY})`} stroke={INK} strokeWidth={6}>
              <rect x={-110} y={-420} width={220} height={420} rx={20} fill="#b8862c" />
              <rect x={-80} y={-380} width={160} height={260} rx={14} fill="#9b1c1c" />
            </g>
          )}
        </g>
      )}

      {/* === TROPICAL JAVANESE JUNGLE (HUTAN TARIK / MAJAPAHIT) === */}
      {env === "forest" && (
        <g>
          {/* Misty volcano/mountain ridge (Penanggungan / Arjuno) */}
          <path d={`M -80 ${groundY} L ${W * 0.22 + far} ${H * 0.36} L ${W * 0.55 + far} ${groundY} Z`} fill="#4c7a62" opacity={0.55} filter="url(#farBlur)" />
          <path d={`M ${W * 0.38 + far} ${groundY} L ${W * 0.78 + far} ${H * 0.31} L ${W + 120} ${groundY} Z`} fill="#3b6852" opacity={0.62} filter="url(#farBlur)" />
          {/* Rolling jungle hills */}
          <path d={`M -100 ${H * 0.54} Q ${W * 0.25} ${H * 0.45} ${W * 0.55} ${H * 0.52} Q ${W * 0.85} ${H * 0.44} ${W + 100} ${H * 0.54} L ${W + 100} ${H} L -100 ${H} Z`} fill="#376838" filter="url(#soft)" />
          {/* Sunbeams through canopy */}
          <polygon points={`140,0 320,0 560,${groundY} 280,${groundY}`} fill="url(#sunbeam)" />
          <polygon points={`640,0 820,0 1000,${groundY} 760,${groundY}`} fill="url(#sunbeam)" />
          {/* Midground lush tropical banyan & palm silhouettes */}
          {[0, 1, 2, 3, 4].map((i) => {
            const tx = ((i * 270 + mid) % (W + 270)) - 90;
            const sway = Math.sin(t * 1.4 + i) * 2.5;
            return (
              <g key={i} transform={`translate(${tx} ${groundY + 10}) rotate(${sway * 0.4})`}>
                <path d="M -18 0 Q -12 -140 -6 -240 L 12 -240 Q 16 -140 22 0 Z" fill="#4f331b" stroke="#26170b" strokeWidth={4} />
                <circle cx={-48} cy={-245} r={78} fill="#2d5f2e" stroke="#18381a" strokeWidth={4} />
                <circle cx={48} cy={-240} r={74} fill="#366e32" stroke="#18381a" strokeWidth={4} />
                <circle cx={0} cy={-295} r={88} fill="#3f7c36" stroke="#18381a" strokeWidth={4} />
              </g>
            );
          })}
          {/* Drifting golden jungle pollen / light motes */}
          {Array.from({ length: 14 }).map((_, i) => (
            <circle
              key={i}
              cx={((i * 179 + t * 20) % W)}
              cy={H * 0.25 + ((i * 97 + Math.sin(t * 1.5 + i) * 30) % (H * 0.4))}
              r={3 + (i % 3)}
              fill="#fff3b0"
              opacity={0.55 + 0.35 * Math.sin(t * 3 + i)}
            />
          ))}
        </g>
      )}

      {/* === BATTLEFIELD (DAHA / KEDIRI) === */}
      {env === "battlefield" && (
        <g>
          {/* Silhouetted terracotta brick Candi Bentar gateway of Daha */}
          <g transform={`translate(${W * 0.5 + far} ${groundY})`} opacity={0.62} fill="#5e3a28" stroke="#2c1910" strokeWidth={4}>
            {/* Left split gate */}
            <path d="M -210 0 L -210 -150 L -190 -180 L -175 -240 L -150 -310 L -120 -310 L -120 0 Z" />
            {/* Right split gate */}
            <path d="M 120 0 L 120 -310 L 150 -310 L 175 -240 L 190 -180 L 210 -150 L 210 0 Z" />
            {/* Side fortress walls */}
            <rect x={-520} y={-110} width={310} height={110} />
            <rect x={210} y={-110} width={310} height={110} />
          </g>
          {/* Billowing animated battle smoke plumes */}
          {[0, 1, 2, 3].map((i) => {
            const sx = W * (0.14 + i * 0.24) + far * 1.3;
            const sy = H * 0.49 - ((t * 18 + i * 35) % 90);
            return <circle key={i} cx={sx} cy={sy} r={95 + (i % 2) * 35} fill="#5c5248" opacity={0.38} filter="url(#farBlur)" />;
          })}
          {/* Flying battle embers */}
          {Array.from({ length: 18 }).map((_, i) => (
            <circle
              key={i}
              cx={((i * 151 + t * 55) % W)}
              cy={groundY - ((t * 60 + i * 67) % (H * 0.52))}
              r={2.5 + (i % 4)}
              fill="#ffae34"
              opacity={0.78}
            />
          ))}
        </g>
      )}

      {/* === 1667 BREDA TREATY DIPLOMATIC HALL === */}
      {isTreatyHall && (
        <g>
          <rect x={0} y={0} width={W} height={groundY} fill="#4f3520" />
          {/* Tall Dutch leaded arched windows with warm afternoon light */}
          {[220, 540, 860].map((wx, i) => (
            <g key={i} transform={`translate(${wx} 0)`}>
              <path d={`M -90 ${groundY - 120} L -90 220 Q 0 110 90 220 L 90 ${groundY - 120} Z`} fill="#e9d8a6" stroke="#2c1a0e" strokeWidth={8} />
              <line x1={0} y1={140} x2={0} y2={groundY - 120} stroke="#2c1a0e" strokeWidth={5} />
              <line x1={-90} y1={340} x2={90} y2={340} stroke="#2c1a0e" strokeWidth={5} />
              <line x1={-90} y1={520} x2={90} y2={520} stroke="#2c1a0e" strokeWidth={5} />
            </g>
          ))}
          {/* Oak wainscotting */}
          <rect x={0} y={groundY - 140} width={W} height={140} fill="#3c2514" stroke="#24150a" strokeWidth={6} />
          {/* Framed antique world map on center wall */}
          <rect x={W / 2 - 190} y={240} width={380} height={240} rx={6} fill="#d8c394" stroke="#c89a32" strokeWidth={10} />
          <path d={`M ${W / 2 - 140} 360 Q ${W / 2} 280 ${W / 2 + 140} 360`} fill="none" stroke="#8a3228" strokeWidth={5} strokeDasharray="10 8" />
          {/* Diagonal warm sunbeams */}
          <polygon points={`140,220 310,220 480,${groundY} 220,${groundY}`} fill="url(#sunbeam)" />
          <polygon points={`760,220 930,220 1050,${groundY} 800,${groundY}`} fill="url(#sunbeam)" />
        </g>
      )}

      {/* === BANDA ISLANDS VOLCANIC NUTMEG GROVE === */}
      {env === "banda_island" && (
        <g>
          {/* Turquoise Banda Sea horizon */}
          <rect x={0} y={H * 0.48} width={W} height={groundY - H * 0.48} fill="#368da3" />
          {/* Iconic Gunung Api Banda volcanic cone */}
          <path d={`M ${W * 0.14 + far} ${H * 0.56} L ${W * 0.46 + far} ${H * 0.24} L ${W * 0.54 + far} ${H * 0.24} L ${W * 0.88 + far} ${H * 0.56} Z`} fill="#3b6e56" stroke="#224234" strokeWidth={4} />
          <path d={`M ${W * 0.46 + far} ${H * 0.24} Q ${W * 0.50 + far} ${H * 0.18} ${W * 0.56 + far} ${H * 0.14}`} fill="none" stroke="#eef6f7" strokeWidth={14} strokeLinecap="round" opacity={0.45} filter="url(#soft)" />
          {/* Lush nutmeg trees with tiny golden fruits */}
          {[110, 340, 740, 960].map((tx, i) => (
            <g key={i} transform={`translate(${tx + mid * 0.5} ${groundY + 12})`}>
              <rect x={-14} y={-210} width={28} height={210} fill="#5c3a1e" stroke="#2a190c" strokeWidth={4} />
              <circle cx={-38} cy={-215} r={68} fill="#2e6b34" stroke="#183d1c" strokeWidth={4} />
              <circle cx={38} cy={-210} r={64} fill="#367a38" stroke="#183d1c" strokeWidth={4} />
              <circle cx={0} cy={-262} r={76} fill="#3e8a3c" stroke="#183d1c" strokeWidth={4} />
              {/* Golden nutmeg fruits glowing in canopy */}
              <circle cx={-26} cy={-240} r={10} fill="#E8B838" stroke={INK} strokeWidth={2.5} />
              <circle cx={28} cy={-224} r={10} fill="#E8B838" stroke={INK} strokeWidth={2.5} />
              <circle cx={4} cy={-278} r={9} fill="#E8B838" stroke={INK} strokeWidth={2.5} />
            </g>
          ))}
        </g>
      )}

      {/* === 1664 COLONIAL NEW AMSTERDAM HARBOUR === */}
      {env === "manhattan_colonial" && (
        <g>
          <rect x={0} y={H * 0.50} width={W} height={groundY - H * 0.50} fill="#467a99" />
          {/* Dutch stepped-gable houses + rotating windmill */}
          {[140, 310, 480, 780, 940].map((hx, i) => (
            <g key={i} transform={`translate(${hx + far * 0.8} ${groundY})`} stroke="#2b1c10" strokeWidth={4}>
              <rect x={-56} y={-190 - (i % 2) * 35} width={112} height={190 + (i % 2) * 35} fill={i % 2 ? "#b85c38" : "#d8c39a"} />
              <polygon points={`-62,${-190 - (i % 2) * 35} 0,${-260 - (i % 2) * 35} 62,${-190 - (i % 2) * 35}`} fill="#7a321c" />
              <rect x={-20} y={-120} width={40} height={44} fill="#f4df9a" />
            </g>
          ))}
          {/* Iconic Dutch wooden windmill */}
          <g transform={`translate(${W * 0.62 + far} ${groundY})`}>
            <polygon points="-44,0 -24,-250 24,-250 44,0" fill="#8f623a" stroke="#2b1c10" strokeWidth={4} />
            <g transform={`translate(0 -220) rotate(${t * 32})`} stroke="#2b1c10" strokeWidth={5}>
              {[0, 90, 180, 270].map((a) => (
                <g key={a} transform={`rotate(${a})`}>
                  <line x1={0} y1={0} x2={0} y2={-120} />
                  <rect x={4} y={-114} width={22} height={74} fill="#efe4c8" opacity={0.9} strokeWidth={3} />
                </g>
              ))}
              <circle r={12} fill="#4a2e16" />
            </g>
          </g>
        </g>
      )}

      {/* === MODERN MANHATTAN / NEW YORK FINANCIAL SKYLINE === */}
      {env === "manhattan_modern" && (
        <g>
          {/* Glowing twilight golden horizon */}
          <rect x={0} y={H * 0.42} width={W} height={groundY - H * 0.42} fill="#e88a4c" opacity={0.35} />
          {/* Distant towering skyscrapers */}
          {[
            [70, 320, 95], [175, 440, 105], [290, 560, 110], [420, 480, 95],
            [530, 660, 115], [660, 510, 100], [775, 420, 105], [895, 350, 110],
          ].map(([bx, bh, bw], i) => (
            <g key={i} transform={`translate(${bx + far * 0.5} ${groundY})`}>
              <rect x={0} y={-bh} width={bw} height={bh} fill={i % 2 ? "#1e2f4d" : "#263c60"} stroke="#0e1726" strokeWidth={4} />
              {i === 4 && <line x1={bw / 2} y1={-bh} x2={bw / 2} y2={-bh - 110} stroke="#ffe89e" strokeWidth={6} />}
              {i === 2 && <polygon points={`0,${-bh} ${bw / 2},${-bh - 68} ${bw},${-bh}`} fill="#324f7a" stroke="#0e1726" strokeWidth={4} />}
              {/* Sparkling skyscraper lights */}
              {Array.from({ length: Math.floor(bh / 42) }).map((_, r) =>
                [14, 38, 62].map((cx, c) => (
                  <rect
                    key={`${r}_${c}`}
                    x={cx}
                    y={-bh + 24 + r * 36}
                    width={14}
                    height={16}
                    fill="#ffe88a"
                    opacity={((i * 7 + r * 3 + c) % 4 === 0) ? 0.2 : 0.88}
                  />
                ))
              )}
            </g>
          ))}
        </g>
      )}

      {/* === SOMBER DARK BANDA (FINAL HAUNTING HOOK) === */}
      {env === "dark_banda" && (
        <g>
          {/* Heavy brooding volcanic mountain silhouette */}
          <path d={`M -60 ${groundY} L ${W * 0.45 + far} ${H * 0.28} L ${W * 0.55 + far} ${H * 0.28} L ${W + 80} ${groundY} Z`} fill="#1c2630" opacity={0.85} />
          {/* Slow brooding dark clouds */}
          {[0, 1, 2, 3].map((i) => (
            <ellipse key={i} cx={((i * 340 + t * 14) % (W + 300)) - 150} cy={220 + (i % 2) * 90} rx={210} ry={62} fill="#121a24" opacity={0.62} filter="url(#farBlur)" />
          ))}
          {/* Subtle falling tropical storm rain streaks */}
          {Array.from({ length: 24 }).map((_, i) => {
            const rx = ((i * 137 + t * 40) % W);
            const ry = ((i * 193 + t * 320) % groundY);
            return <line key={i} x1={rx} y1={ry} x2={rx - 14} y2={ry + 44} stroke="#9ab4c8" strokeOpacity={0.28} strokeWidth={2.5} />;
          })}
        </g>
      )}

      {/* === OTHER EXTERIORS === */}
      {!interior && env !== "forest" && env !== "battlefield" && env !== "banda_island" && env !== "manhattan_colonial" && env !== "manhattan_modern" && env !== "dark_banda" && (
        <g filter="url(#soft)">
          {env === "sea" || env === "beach" ? (
            <rect x={0} y={H * 0.5} width={W} height={H * 0.2} fill={p.far} />
          ) : (
            <path
              d={`M ${(far % 400) - 400} ${H * 0.52} ${Array.from({ length: 8 })
                .map((_, i) => `Q ${(far % 400) - 400 + i * 300 + 150} ${H * (0.4 + (i % 2) * 0.05)} ${(far % 400) - 400 + (i + 1) * 300} ${H * 0.52}`)
                .join(" ")} L ${W + 400} ${H} L -400 ${H} Z`}
              fill={p.far}
            />
          )}
        </g>
      )}

      {/* === GROUND PLANE === */}
      <path d={`M 0 ${groundY} Q ${W / 2} ${groundY - 22} ${W} ${groundY} L ${W} ${H} L 0 ${H} Z`} fill="url(#grd)" />
      {/* Ground line rim highlight */}
      <path d={`M 0 ${groundY} Q ${W / 2} ${groundY - 22} ${W} ${groundY}`} fill="none" stroke="#000" strokeOpacity={0.28} strokeWidth={5} />

      {/* Palace tiled floor perspective + red carpet */}
      {(isJavaneseHall || isYuanHall || env === "throne") && (
        <g>
          {/* Perspective floor tiles */}
          {[-2, -1, 0, 1, 2].map((k) => (
            <line key={k} x1={W / 2 + k * 140} y1={groundY} x2={W / 2 + k * 340} y2={H} stroke="#000" strokeOpacity={0.14} strokeWidth={3} />
          ))}
          {[0.25, 0.55, 0.85].map((u) => (
            <line key={u} x1={0} y1={groundY + (H - groundY) * u} x2={W} y2={groundY + (H - groundY) * u} stroke="#000" strokeOpacity={0.14} strokeWidth={3} />
          ))}
          {/* Royal woven runner carpet */}
          <polygon points={`${W * 0.36},${groundY} ${W * 0.64},${groundY} ${W * 0.76},${H} ${W * 0.24},${H}`} fill={isYuanHall ? "#8F181E" : "#9E2428"} opacity={0.82} />
          <polygon points={`${W * 0.375},${groundY} ${W * 0.625},${groundY} ${W * 0.735},${H} ${W * 0.265},${H}`} fill="none" stroke="#E8B838" strokeWidth={5} opacity={0.85} />
        </g>
      )}

      {/* Foreground foliage silhouettes for forest (depth framing!) */}
      {env === "forest" && (
        <g transform={`translate(${fg * 0.25} 0)`} fill="#1f421a" opacity={0.78}>
          <ellipse cx={60} cy={H - 20} rx={150} ry={95} />
          <ellipse cx={W - 60} cy={H - 15} rx={165} ry={100} />
          <ellipse cx={180} cy={H + 10} rx={120} ry={75} fill="#295222" />
          <ellipse cx={W - 190} cy={H + 10} rx={130} ry={75} fill="#295222" />
        </g>
      )}

      {/* Atmospheric vignette + vintage border */}
      <rect width={W} height={H} fill="url(#sceneVignette)" pointerEvents="none" />
      <rect x={18} y={18} width={W - 36} height={H - 36} fill="none" stroke="#EFE2BE" strokeOpacity={0.22} strokeWidth={2.5} rx={6} />
    </svg>
  );
};
