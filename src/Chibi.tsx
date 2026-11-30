import React from "react";
import { staticFile } from "remotion";
import type { Costume, Expr, HoldItem, Pose } from "./types";

// Pro-animator Chibi peg-doll: subtle cel-shading rim & shadow, natural blinking + eye catchlights,
// dynamic secondary motion (breathing head bob, animated fight swings, cheer bounces, waving),
// plus authentic Javanese & Yuan-dynasty hats and weapons (mahkota, yuan_crown, mongol helmet, keris, dao, kalung).

const INK = "#161616";
const OUT = 5;

type ArmSet = { l: [number, number]; r: [number, number]; lElbow?: [number, number]; rElbow?: [number, number] };
const SH_L: [number, number] = [86, 196];
const SH_R: [number, number] = [154, 196];

const ARMS: Record<Pose, ArmSet> = {
  idle: { l: [66, 262], r: [174, 262] },
  wave: { l: [66, 262], r: [204, 128], rElbow: [196, 178] },
  point: { l: [70, 258], r: [230, 186], rElbow: [196, 196] },
  cheer: { l: [44, 120], r: [196, 120], lElbow: [56, 170], rElbow: [184, 170] },
  shock: { l: [78, 128], r: [162, 128], lElbow: [58, 178], rElbow: [182, 178] },
  hold: { l: [70, 258], r: [196, 222], rElbow: [184, 232] },
  fight: { l: [62, 240], r: [206, 142], rElbow: [198, 190] },
  sad: { l: [100, 272], r: [140, 272] },
  shrug: { l: [40, 168], r: [200, 168], lElbow: [58, 210], rElbow: [182, 210] },
  think: { l: [70, 258], r: [146, 152], rElbow: [190, 210] },
  give: { l: [70, 258], r: [222, 214], rElbow: [190, 214] },
};

const Hat: React.FC<{ c: Costume }> = ({ c }) => {
  const col = c.hatColor ?? "#1b1b1b";
  const plume = c.plume ?? "#c62828";
  switch (c.hat) {
    case "bicorne":
      return (
        <g>
          <path d="M 22 66 Q 120 -18 218 66 Q 170 44 120 46 Q 70 44 22 66 Z" fill={col} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <path d="M 30 62 Q 120 52 210 62" fill="none" stroke="#d4a72c" strokeWidth={6} />
          <circle cx={120} cy={30} r={11} fill="#1f4fbf" stroke="#fff" strokeWidth={5} />
          <circle cx={120} cy={30} r={4} fill="#d62828" />
        </g>
      );
    case "tricorne":
      return (
        <g>
          <path d="M 34 60 Q 60 6 120 10 Q 180 6 206 60 Q 160 40 120 52 Q 80 40 34 60 Z" fill={col} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <path d="M 40 58 Q 80 40 120 52 Q 160 40 200 58" fill="none" stroke="#d4a72c" strokeWidth={5} />
        </g>
      );
    case "crown":
      return (
        <g>
          <path d="M 64 56 L 60 6 L 88 30 L 120 0 L 152 30 L 180 6 L 176 56 Z" fill="#F2C230" stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <circle cx={120} cy={40} r={8} fill="#c62828" stroke={INK} strokeWidth={3} />
          <circle cx={86} cy={44} r={6} fill="#1f4fbf" stroke={INK} strokeWidth={3} />
          <circle cx={154} cy={44} r={6} fill="#2e8b3a" stroke={INK} strokeWidth={3} />
        </g>
      );
    case "mahkota":
      // Authentic Javanese Singasari / Kediri / Majapahit tiered golden mahkota with sumping ear ornaments
      return (
        <g>
          {/* Sumping gold ear wings */}
          <path d="M 56 88 Q 34 74 44 52 Q 58 60 62 78 Z" fill="#E8B838" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M 184 88 Q 206 74 196 52 Q 182 60 178 78 Z" fill="#E8B838" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          {/* Base headband */}
          <path d="M 58 62 Q 120 46 182 62 L 176 42 Q 120 26 64 42 Z" fill="#E0AC28" stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          {/* Ornate tiered Javanese crown spire (Makuta) */}
          <path d="M 74 44 L 84 12 L 102 22 L 120 -16 L 138 22 L 156 12 L 166 44 Q 120 32 74 44 Z" fill="#F4C83C" stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          {/* Highlight & central ruby jewel */}
          <path d="M 120 -8 L 128 24 L 112 24 Z" fill="#FFF1A8" opacity={0.65} />
          <polygon points="120,26 129,40 120,52 111,40" fill={plume} stroke={INK} strokeWidth={3} />
          <circle cx={86} cy={46} r={5} fill="#FFF2B2" stroke={INK} strokeWidth={2.5} />
          <circle cx={154} cy={46} r={5} fill="#FFF2B2" stroke={INK} strokeWidth={2.5} />
        </g>
      );
    case "yuan_crown":
      // Authentic Yuan-dynasty imperial Kublai Khan hat (fur brim, crimson dome, golden lotus finial)
      return (
        <g>
          <path d="M 48 68 Q 52 10 120 6 Q 188 10 192 68 Z" fill={col === "#1b1b1b" ? "#9C1C22" : col} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          {/* Golden embroidery ribs */}
          <path d="M 88 18 Q 84 40 82 58 M 152 18 Q 156 40 158 58 M 120 8 L 120 56" fill="none" stroke="#E8B838" strokeWidth={3.5} opacity={0.85} />
          {/* Plush dark sable fur brim */}
          <path d="M 42 66 Q 120 44 198 66 Q 196 82 182 82 Q 120 64 58 82 Q 44 82 42 66 Z" fill="#3D2618" stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          {/* Golden lotus finial & imperial gem */}
          <circle cx={120} cy={-4} r={11} fill="#F2C94C" stroke={INK} strokeWidth={4} />
          <path d="M 120 -15 L 120 -28" stroke="#F2C94C" strokeWidth={6} strokeLinecap="round" />
          <circle cx={120} cy={44} r={9} fill="#F2C94C" stroke={INK} strokeWidth={3} />
        </g>
      );
    case "mongol":
      // Conical steel Mongol war helmet with fur trim, ear flaps & crimson tassel
      return (
        <g>
          <path d="M 52 72 L 46 108 Q 56 116 68 106 L 70 72 Z" fill="#4b3526" stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <path d="M 188 72 L 194 108 Q 184 116 172 106 L 170 72 Z" fill="#4b3526" stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <path d="M 54 68 Q 66 20 120 4 Q 174 20 186 68 Z" fill={col === "#1b1b1b" ? "#6c747e" : col} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          {/* Metallic gleam */}
          <path d="M 80 56 Q 88 28 112 16" fill="none" stroke="#dce4ec" strokeWidth={5} strokeLinecap="round" opacity={0.55} />
          <rect x={50} y={56} width={140} height={18} rx={9} fill="#5c402e" stroke={INK} strokeWidth={OUT} />
          <path d="M 120 4 L 120 -18" stroke={INK} strokeWidth={7} strokeLinecap="round" />
          <path d="M 120 -12 Q 138 -20 144 -2 Q 130 2 120 -6 Z" fill={plume} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        </g>
      );
    case "tophat":
      return (
        <g>
          <rect x={72} y={-30} width={96} height={86} rx={6} fill={col} stroke={INK} strokeWidth={OUT} />
          <rect x={72} y={30} width={96} height={14} fill="#7a1c1c" />
          <ellipse cx={120} cy={58} rx={72} ry={12} fill={col} stroke={INK} strokeWidth={OUT} />
        </g>
      );
    case "shako":
      return (
        <g>
          <path d="M 76 60 L 82 -6 L 158 -6 L 164 60 Z" fill={col} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <path d="M 70 62 Q 120 78 170 62 L 168 54 Q 120 66 72 54 Z" fill="#111" stroke={INK} strokeWidth={3} />
          <path d="M 82 4 L 158 4" stroke="#d4a72c" strokeWidth={6} />
          <ellipse cx={120} cy={-26} rx={11} ry={22} fill={plume} stroke={INK} strokeWidth={3} />
          <circle cx={120} cy={28} r={9} fill="#d4a72c" stroke={INK} strokeWidth={3} />
        </g>
      );
    case "turban":
      return (
        <g>
          <path d="M 52 70 Q 44 8 120 2 Q 196 8 188 70 Q 120 50 52 70 Z" fill={col === "#1b1b1b" ? "#f4f1e8" : col} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <path d="M 60 52 Q 120 24 180 52 M 64 34 Q 120 10 176 34" fill="none" stroke={INK} strokeOpacity={0.35} strokeWidth={4} />
          <circle cx={120} cy={40} r={10} fill="#c62828" stroke="#F2C230" strokeWidth={4} />
          <path d="M 120 30 Q 110 0 132 -12" fill="none" stroke={plume} strokeWidth={7} strokeLinecap="round" />
        </g>
      );
    case "roman":
      return (
        <g>
          <path d="M 52 74 Q 50 6 120 4 Q 190 6 188 74 L 170 74 Q 166 36 120 34 Q 74 36 70 74 Z" fill="#D9A93A" stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <path d="M 70 16 Q 120 -44 170 16 Q 120 -6 70 16 Z" fill={plume} stroke={INK} strokeWidth={4} />
        </g>
      );
    case "fez":
      return (
        <g>
          <path d="M 82 54 L 90 0 L 150 0 L 158 54 Z" fill={col === "#1b1b1b" ? "#b81d24" : col} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <path d="M 120 0 Q 150 10 152 44" fill="none" stroke="#111" strokeWidth={4} />
        </g>
      );
    case "pickelhaube":
      return (
        <g>
          <path d="M 56 66 Q 56 10 120 8 Q 184 10 184 66 Z" fill={col} stroke={INK} strokeWidth={OUT} />
          <path d="M 112 10 L 120 -34 L 128 10 Z" fill="#d4a72c" stroke={INK} strokeWidth={3} />
          <circle cx={120} cy={40} r={10} fill="#d4a72c" stroke={INK} strokeWidth={3} />
        </g>
      );
    case "kepi":
      return (
        <g>
          <path d="M 70 62 L 78 10 L 162 10 L 170 62 Z" fill={col} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
          <path d="M 60 64 Q 120 84 180 64 L 172 56 L 68 56 Z" fill="#111" />
        </g>
      );
    case "viking":
      return (
        <g>
          <path d="M 56 70 Q 56 10 120 8 Q 184 10 184 70 Z" fill="#9aa3ad" stroke={INK} strokeWidth={OUT} />
          <path d="M 58 46 Q 20 30 26 -10 Q 46 30 72 34" fill="#f1ead6" stroke={INK} strokeWidth={4} />
          <path d="M 182 46 Q 220 30 214 -10 Q 194 30 168 34" fill="#f1ead6" stroke={INK} strokeWidth={4} />
          <path d="M 120 10 L 120 70" stroke={INK} strokeWidth={4} />
        </g>
      );
    case "cap":
      return (
        <g>
          <path d="M 58 62 Q 58 14 120 10 Q 182 14 182 62 Z" fill={col} stroke={INK} strokeWidth={OUT} />
          <rect x={54} y={52} width={132} height={14} rx={5} fill="#E8B838" stroke={INK} strokeWidth={3.5} />
          <circle cx={120} cy={12} r={8} fill="#E8B838" stroke={INK} strokeWidth={3} />
        </g>
      );
    case "laurel":
      return (
        <g fill="#4f8a2b" stroke={INK} strokeWidth={3}>
          {Array.from({ length: 7 }).map((_, i) => (
            <ellipse key={i} cx={70 + i * 17} cy={52 - Math.sin((i / 6) * Math.PI) * 18} rx={10} ry={6} transform={`rotate(${-40 + i * 13} ${70 + i * 17} ${52 - Math.sin((i / 6) * Math.PI) * 18})`} />
          ))}
        </g>
      );
    case "headscarf":
      return <path d="M 50 110 Q 40 20 120 16 Q 200 20 190 110 Q 186 60 120 52 Q 54 60 50 110 Z" fill={col === "#1b1b1b" ? "#7b4a9a" : col} stroke={INK} strokeWidth={OUT} />;
    case "pith":
      return (
        <g>
          <ellipse cx={120} cy={60} rx={86} ry={14} fill="#e8dcb4" stroke={INK} strokeWidth={OUT} />
          <path d="M 66 60 Q 66 8 120 6 Q 174 8 174 60 Z" fill="#e8dcb4" stroke={INK} strokeWidth={OUT} />
        </g>
      );
    default:
      return null;
  }
};

const Hair: React.FC<{ c: Costume; back?: boolean }> = ({ c, back }) => {
  const col = c.hairColor ?? "#3a2717";
  if (c.hat === "wig" || c.hair === "wig") {
    const w = c.hairColor ?? "#f3f0ea";
    return back ? (
      <path d="M 60 150 Q 34 100 62 54 Q 120 10 178 54 Q 206 100 180 150 Z" fill={w} stroke={INK} strokeWidth={OUT} />
    ) : (
      <g fill={w} stroke={INK} strokeWidth={4}>
        <ellipse cx={58} cy={118} rx={16} ry={13} />
        <ellipse cx={182} cy={118} rx={16} ry={13} />
        <path d="M 66 70 Q 120 30 174 70 Q 150 52 120 56 Q 90 52 66 70 Z" />
      </g>
    );
  }
  if (back) {
    if (c.hair === "long") return <path d="M 56 172 Q 38 92 68 48 Q 120 20 172 48 Q 202 92 184 172 Z" fill={col} stroke={INK} strokeWidth={OUT} />;
    if (c.hair === "bun") return <circle cx={120} cy={30} r={24} fill={col} stroke={INK} strokeWidth={OUT} />;
    return null;
  }
  if (c.hair === "none" || !c.hair) return null;
  if (c.hair === "curly")
    return (
      <g fill={col} stroke={INK} strokeWidth={3}>
        {[70, 92, 116, 140, 164, 82, 152].map((x, i) => (
          <circle key={i} cx={x} cy={i > 4 ? 66 : 54 - Math.sin(((x - 70) / 94) * Math.PI) * 12} r={17} />
        ))}
      </g>
    );
  return <path d="M 60 96 Q 56 40 120 36 Q 184 40 180 96 Q 170 66 140 62 Q 120 74 96 62 Q 70 66 60 96 Z" fill={col} stroke={INK} strokeWidth={4} />;
};

const Mouth: React.FC<{ e: Expr; dx: number }> = ({ e, dx }) => {
  const cx = 120 + dx;
  switch (e) {
    case "grin":
      return (
        <g>
          <path d={`M ${cx - 21} 127 Q ${cx} 152 ${cx + 21} 127 Z`} fill="#5a1414" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d={`M ${cx - 15} 129 L ${cx + 15} 129`} stroke="#fff" strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    case "open":
      return <ellipse cx={cx} cy={134} rx={9} ry={11} fill="#5a1414" stroke={INK} strokeWidth={4} />;
    case "shock":
      return <ellipse cx={cx} cy={138} rx={13} ry={18} fill="#3a0d0d" stroke={INK} strokeWidth={4} />;
    case "jawdrop":
      return <rect x={cx - 15} y={124} width={30} height={116} rx={15} fill="#3a0d0d" stroke={INK} strokeWidth={4} />;
    case "sad":
    case "worried":
      return <path d={`M ${cx - 16} 140 Q ${cx} 128 ${cx + 16} 140`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
    case "angry":
      return <path d={`M ${cx - 17} 141 Q ${cx} 128 ${cx + 17} 141`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />;
    case "dead":
      return <path d={`M ${cx - 14} 136 L ${cx + 14} 136`} stroke={INK} strokeWidth={5} strokeLinecap="round" />;
    case "smug":
      return <path d={`M ${cx - 16} 132 Q ${cx + 4} 142 ${cx + 20} 125`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
    default:
      return <path d={`M ${cx - 16} 130 Q ${cx} 142 ${cx + 16} 130`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
  }
};

export const HeldItem: React.FC<{ item: HoldItem; flag?: string }> = ({ item, flag }) => {
  switch (item) {
    case "nutmeg":
      return (
        <g>
          <circle cx={0} cy={-26} r={28} fill="#FFE14D" opacity={0.28} />
          <ellipse cx={0} cy={-26} rx={18} ry={22} fill="#8C4E22" stroke={INK} strokeWidth={4} />
          <path d="M -10 -34 Q 0 -44 10 -34 Q 4 -24 10 -16 Q 0 -8 -10 -16 Q -4 -24 -10 -34 Z" fill="#C92828" stroke={INK} strokeWidth={2} />
          <ellipse cx={0} cy={-26} rx={7} ry={9} fill="#4D260E" />
        </g>
      );
    case "axe":
      return (
        <g>
          <rect x={-5} y={-110} width={10} height={124} rx={4} fill="#7a4c28" stroke={INK} strokeWidth={3.5} />
          <path d="M 4 -104 Q 42 -114 48 -84 Q 36 -66 4 -76 Z" fill="#cfd8e0" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M 38 -102 Q 45 -88 37 -74" fill="none" stroke="#fff" strokeWidth={3} opacity={0.7} />
        </g>
      );
    case "sprout":
      return (
        <g>
          <path d="M -16 0 L -22 -28 L 22 -28 L 16 0 Z" fill="#9c5a2c" stroke={INK} strokeWidth={3.5} />
          <path d="M 0 -28 Q 0 -58 0 -74" fill="none" stroke="#2f7a2c" strokeWidth={6} strokeLinecap="round" />
          <path d="M 0 -54 Q -28 -74 -20 -46 Q -8 -44 0 -54 Z" fill="#4cb038" stroke={INK} strokeWidth={3} />
          <path d="M 0 -64 Q 28 -84 22 -54 Q 10 -52 0 -64 Z" fill="#62c946" stroke={INK} strokeWidth={3} />
        </g>
      );
    case "keris":
      // Authentic Javanese wavy-bladed Keris (luk 5) with ornate golden ukiran hilt
      return (
        <g>
          <path
            d="M -6 -10 Q -12 -32 4 -48 Q -10 -66 5 -84 Q -8 -102 0 -122 Q 10 -100 0 -82 Q 13 -64 0 -46 Q 11 -30 5 -10 Z"
            fill="#d4dce6"
            stroke={INK}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
          {/* Pamor shimmer line */}
          <path d="M 0 -22 Q 3 -48 -1 -74 Q 3 -94 0 -112" fill="none" stroke="#fff" strokeOpacity={0.65} strokeWidth={2} />
          {/* Golden ganja guard + curved Javanese hilt */}
          <path d="M -16 -10 L 18 -14 L 14 -4 L -14 -4 Z" fill="#E8B838" stroke={INK} strokeWidth={3} />
          <path d="M -5 -4 Q -6 14 4 20 L 10 16 Q 4 10 5 -4 Z" fill="#6b3e1a" stroke={INK} strokeWidth={3} />
        </g>
      );
    case "dao":
      // Curved Yuan / Mongol war sabre (Dao) with crimson ring tassel
      return (
        <g>
          <path d="M -5 -12 Q -12 -64 12 -118 Q 22 -106 16 -92 Q 4 -54 6 -12 Z" fill="#dce3eb" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <rect x={-16} y={-14} width={32} height={7} rx={3} fill="#d4a72c" stroke={INK} strokeWidth={3} />
          <rect x={-4} y={-7} width={8} height={22} fill="#4e2e18" stroke={INK} strokeWidth={2.5} />
          <path d="M 0 15 Q -14 26 -8 36 Q 2 32 0 15 Z" fill="#c62828" stroke={INK} strokeWidth={2.5} />
        </g>
      );
    case "sword":
      return (
        <g>
          <path d="M -5 -12 L -4 -110 L 0 -124 L 4 -110 L 5 -12 Z" fill="#dfe6ee" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <rect x={-20} y={-14} width={40} height={8} rx={3} fill="#d4a72c" stroke={INK} strokeWidth={3} />
          <rect x={-4} y={-6} width={8} height={20} fill="#5b3a1e" stroke={INK} strokeWidth={2} />
        </g>
      );
    case "dagger":
      return (
        <g>
          <path d="M -4 -8 L -3 -52 L 0 -60 L 3 -52 L 4 -8 Z" fill="#dfe6ee" stroke={INK} strokeWidth={3} />
          <rect x={-12} y={-10} width={24} height={6} fill="#d4a72c" stroke={INK} strokeWidth={2} />
        </g>
      );
    case "musket":
      return (
        <g transform="rotate(-8) translate(0 40)">
          <rect x={-5} y={-130} width={10} height={160} rx={3} fill="#6b4423" stroke={INK} strokeWidth={3} />
          <rect x={-3} y={-150} width={6} height={30} fill="#aab4bf" stroke={INK} strokeWidth={2} />
        </g>
      );
    case "spear":
      return (
        <g>
          <rect x={-4} y={-150} width={8} height={190} fill="#7a5230" stroke={INK} strokeWidth={3} />
          <path d="M -12 -146 L 0 -186 L 12 -146 Z" fill="#cfd6de" stroke={INK} strokeWidth={3} />
          <path d="M 4 -144 Q 20 -138 16 -122 Q 8 -130 4 -136 Z" fill="#c62828" stroke={INK} strokeWidth={2.5} />
        </g>
      );
    case "flag":
      return (
        <g>
          <rect x={-4} y={-150} width={8} height={170} fill="#7a5230" stroke={INK} strokeWidth={3} />
          <g transform="translate(4 -150)">
            <rect width={84} height={58} fill="#fff" stroke={INK} strokeWidth={4} />
            {flag && <image href={staticFile(`flags/${flag}.svg`)} width={84} height={58} preserveAspectRatio="none" />}
          </g>
        </g>
      );
    case "scroll":
    case "letter":
    case "map":
      return (
        <g>
          <rect x={-30} y={-48} width={60} height={52} rx={5} fill={item === "map" ? "#d8c79a" : "#f6ecd4"} stroke={INK} strokeWidth={4} />
          <path d="M -20 -34 L 20 -34 M -20 -22 L 16 -22 M -20 -10 L 10 -10" stroke={INK} strokeOpacity={0.5} strokeWidth={3} />
          <circle cx={16} cy={-8} r={6} fill="#c62828" stroke={INK} strokeWidth={2} />
        </g>
      );
    case "moneybag":
      return (
        <g>
          <path d="M -28 0 Q -36 -42 -11 -52 L -15 -64 L 15 -64 L 11 -52 Q 36 -42 28 0 Z" fill="#c9a25a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M -12 -52 L 12 -52" stroke="#8a2020" strokeWidth={5} />
          <circle cx={0} cy={-22} r={11} fill="#F2C230" stroke={INK} strokeWidth={2.5} />
        </g>
      );
    case "briefcase":
      return (
        <g>
          <rect x={-34} y={-10} width={68} height={48} rx={6} fill="#b9c2cc" stroke={INK} strokeWidth={4} />
          <path d="M -12 -10 L -12 -20 L 12 -20 L 12 -10" fill="none" stroke={INK} strokeWidth={4} />
        </g>
      );
    case "baguette":
      return <rect x={-9} y={-118} width={18} height={130} rx={9} fill="#d99a4e" stroke={INK} strokeWidth={4} />;
    case "crown":
      return <path d="M -26 0 L -28 -36 L -12 -20 L 0 -42 L 12 -20 L 28 -36 L 26 0 Z" fill="#F2C230" stroke={INK} strokeWidth={4} strokeLinejoin="round" />;
    case "goblet":
      return <path d="M -16 -50 L 16 -50 Q 14 -24 3 -20 L 3 -4 L 12 0 L -12 0 L -3 -4 L -3 -20 Q -14 -24 -16 -50 Z" fill="#d4a72c" stroke={INK} strokeWidth={4} />;
    case "torch":
      return (
        <g>
          <rect x={-5} y={-70} width={10} height={80} fill="#6b4423" stroke={INK} strokeWidth={3} />
          <path d="M 0 -116 Q 22 -88 10 -70 L -10 -70 Q -22 -88 0 -116 Z" fill="#ff9f1c" stroke={INK} strokeWidth={3} />
        </g>
      );
    case "pointer":
      return <rect x={-3} y={-120} width={6} height={130} fill="#7a5230" stroke={INK} strokeWidth={2} transform="rotate(60)" />;
    case "coin":
      return (
        <g>
          <circle cx={0} cy={-16} r={18} fill="#F2C230" stroke={INK} strokeWidth={4} />
          <text y={-8} textAnchor="middle" fontSize={22} fontWeight={900} fill="#8a6410" fontFamily="sans-serif">$</text>
        </g>
      );
    default:
      return null;
  }
};

export type ChibiProps = {
  costume: Costume;
  pose?: Pose;
  expr?: Expr;
  face?: "left" | "right" | "front";
  hold?: HoldItem;
  holdFlag?: string;
  tint?: string;
  bandage?: boolean;
  frame: number;
  wave?: number;
};

export const Chibi: React.FC<ChibiProps> = ({ costume: c, pose = "idle", expr = "smile", face = "right", hold = "none", holdFlag, tint, bandage, frame }) => {
  const dx = face === "front" ? 0 : 10;
  const skin = tint ?? c.skin ?? "#F3CFA8";
  const arms = ARMS[pose];

  // Dynamic secondary animator motion: wave sway, fight slash, cheer bounce, shock tremble
  const wig = pose === "wave" ? Math.sin(frame * 0.5) * 12 : pose === "fight" ? Math.sin(frame * 0.55) * 14 : 0;
  const cheerBob = pose === "cheer" ? Math.sin(frame * 0.45) * 10 : 0;
  const shockJitter = pose === "shock" ? Math.sin(frame * 1.4) * 2.5 : 0;
  const headBob = Math.sin(frame * 0.14) * 1.6;

  const lHand: [number, number] = [arms.l[0], arms.l[1] + cheerBob];
  const rHand: [number, number] = [arms.r[0] + wig, arms.r[1] + cheerBob + (pose === "fight" ? Math.cos(frame * 0.55) * 8 : 0)];

  // Deterministic natural blink every ~3.2s (seeded by coat hex so cast don't blink identically)
  const seed = (c.coat.charCodeAt(1) + c.coat.charCodeAt(3)) % 53;
  const blinkCycle = (frame + seed * 3) % 105;
  const blinking = !["dead", "shock", "jawdrop"].includes(expr) && blinkCycle >= 98 && blinkCycle <= 102;

  const arm = (sh: [number, number], hand: [number, number], el?: [number, number]) => (
    <path d={el ? `M ${sh[0]} ${sh[1]} Q ${el[0]} ${el[1]} ${hand[0]} ${hand[1]}` : `M ${sh[0]} ${sh[1]} L ${hand[0]} ${hand[1]}`} fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
  );
  const glove = (p: [number, number]) => <circle cx={p[0]} cy={p[1]} r={13} fill="#fff" stroke={INK} strokeWidth={4} />;
  const eyeY = 104;
  const dead = expr === "dead";
  const itemAngle = pose === "point" || pose === "give" ? 60 : pose === "fight" ? 18 + Math.sin(frame * 0.55) * 18 : 0;

  return (
    <g transform={`${face === "left" ? "translate(240 0) scale(-1 1)" : ""} translate(${shockJitter} 0)`}>
      {/* Grounded contact shadow */}
      <ellipse cx={120} cy={318} rx={78} ry={14} fill="#000" opacity={0.32} />

      {/* Royal cape behind body */}
      {c.cape && (
        <path
          d={`M 74 176 Q 40 245 ${30 + Math.sin(frame * 0.16) * 5} 308 L ${210 + Math.sin(frame * 0.16) * 5} 308 Q 200 245 166 176 Z`}
          fill={c.cape}
          stroke={INK}
          strokeWidth={OUT}
          strokeLinejoin="round"
        />
      )}

      <g transform={`translate(0 ${headBob * 0.5})`}>
        <Hair c={c} back />
      </g>

      {/* Body with subtle pro cel-shading rim highlight & side shadow */}
      <path d="M 52 312 Q 46 226 84 176 Q 100 158 120 158 Q 140 158 156 176 Q 194 226 188 312 Z" fill={c.coat} stroke={INK} strokeWidth={OUT} strokeLinejoin="round" />
      {/* Warm left rim highlight */}
      <path d="M 64 298 Q 62 232 92 182" fill="none" stroke="#fff" strokeOpacity={0.2} strokeWidth={9} strokeLinecap="round" />
      {/* Right cel-shadow */}
      <path d="M 152 178 Q 186 228 181 308 L 160 308 Q 168 232 142 182 Z" fill="#000" opacity={0.14} />
      <path d="M 60 300 Q 120 318 180 300" fill="none" stroke="#000" strokeOpacity={0.2} strokeWidth={10} />

      {c.vest && <path d="M 106 166 L 134 166 L 146 310 L 94 310 Z" fill={c.vest} stroke={INK} strokeWidth={3} />}
      {c.vest && [200, 228, 256].map((y) => <circle key={y} cx={120} cy={y} r={4.5} fill="#d4a72c" stroke={INK} strokeWidth={1.6} />)}
      {c.belt && <rect x={56} y={250} width={128} height={15} fill={c.belt} stroke={INK} strokeWidth={3.5} />}
      {c.belt && <rect x={108} y={248} width={24} height={19} rx={3} fill="#E8B838" stroke={INK} strokeWidth={3} />}
      {c.sash && <path d="M 86 180 L 104 172 L 176 288 L 160 300 Z" fill={c.sash} stroke={INK} strokeWidth={3} />}
      {c.epaulets && (
        <g fill="#E0B23A" stroke={INK} strokeWidth={3}>
          <ellipse cx={84} cy={186} rx={21} ry={9.5} />
          <ellipse cx={156} cy={186} rx={21} ry={9.5} />
        </g>
      )}
      {c.collar === "kalung" && (
        <path d="M 88 168 Q 120 206 152 168 Q 120 184 88 168 Z" fill="#F2C230" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      )}
      {c.collar === "cravat" && <path d="M 104 160 L 136 160 L 120 196 Z" fill="#fff" stroke={INK} strokeWidth={3} />}
      {c.collar === "ruff" && <ellipse cx={120} cy={162} rx={46} ry={12} fill="#fff" stroke={INK} strokeWidth={3} />}
      {c.collar === "tie" && <path d="M 114 162 L 126 162 L 130 210 L 120 222 L 110 210 Z" fill="#9b1c1c" stroke={INK} strokeWidth={3} />}

      {/* Left arm behind */}
      {arm(SH_L, lHand, arms.lElbow)}
      {glove(lHand)}

      {/* Head group with gentle alive breathing bob */}
      <g transform={`translate(0 ${headBob})`}>
        <circle cx={120} cy={100} r={64} fill={skin} stroke={INK} strokeWidth={OUT} />
        {/* Soft head shading crescent */}
        <path d="M 156 50 A 62 62 0 0 1 154 152 A 54 60 0 0 0 156 50 Z" fill="#000" opacity={0.09} />
        <ellipse cx={96 + dx} cy={122} rx={11} ry={7} fill="#ff8a8a" opacity={0.32} />
        <ellipse cx={146 + dx} cy={122} rx={11} ry={7} fill="#ff8a8a" opacity={0.32} />

        {/* Comedic injured cheek bandage (Meng Qi envoy gag) */}
        {bandage && (
          <g transform={`translate(${128 + dx} 114) rotate(-18)`}>
            <rect x={-20} y={-8} width={40} height={16} rx={5} fill="#fff8e8" stroke={INK} strokeWidth={3} />
            <rect x={-8} y={-20} width={16} height={40} rx={5} fill="#fff8e8" stroke={INK} strokeWidth={3} />
            <rect x={-16} y={-6} width={32} height={12} rx={3} fill="#fff8e8" />
          </g>
        )}

        <Hair c={c} />
        {c.beard && c.beard !== "none" && (
          <g fill={c.beardColor ?? c.hairColor ?? "#3a2717"} stroke={INK} strokeWidth={3}>
            {c.beard === "full" && <path d="M 62 112 Q 70 168 120 172 Q 170 168 178 112 Q 160 150 120 150 Q 80 150 62 112 Z" />}
            {c.beard === "moustache" && <path d={`M ${98 + dx} 124 Q ${120 + dx} 113 ${142 + dx} 124 Q ${120 + dx} 133 ${98 + dx} 124 Z`} />}
            {c.beard === "goatee" && <path d={`M ${108 + dx} 146 Q ${120 + dx} 172 ${132 + dx} 146 Z`} />}
          </g>
        )}

        {/* Eyes with natural blinking + crisp white catchlights */}
        {dead ? (
          <g stroke={INK} strokeWidth={5} strokeLinecap="round">
            <path d={`M ${92 + dx} ${eyeY - 8} l 14 14 m 0 -14 l -14 14`} />
            <path d={`M ${136 + dx} ${eyeY - 8} l 14 14 m 0 -14 l -14 14`} />
          </g>
        ) : blinking ? (
          <g stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none">
            <path d={`M ${92 + dx} ${eyeY} Q ${100 + dx} ${eyeY + 5} ${108 + dx} ${eyeY}`} />
            <path d={`M ${132 + dx} ${eyeY} Q ${140 + dx} ${eyeY + 5} ${148 + dx} ${eyeY}`} />
          </g>
        ) : (
          <g>
            <ellipse cx={100 + dx} cy={eyeY} rx={7.5} ry={expr === "shock" || expr === "jawdrop" ? 11 : 8.5} fill={INK} />
            <ellipse cx={140 + dx} cy={eyeY} rx={7.5} ry={expr === "shock" || expr === "jawdrop" ? 11 : 8.5} fill={INK} />
            <circle cx={97.5 + dx} cy={eyeY - 3} r={2.4} fill="#fff" />
            <circle cx={137.5 + dx} cy={eyeY - 3} r={2.4} fill="#fff" />
          </g>
        )}

        {(expr === "angry" || expr === "smug") && (
          <g stroke={INK} strokeWidth={5.5} strokeLinecap="round">
            <path d={`M ${87 + dx} ${expr === "angry" ? 83 : 90} L ${110 + dx} ${expr === "angry" ? 93 : 88}`} />
            <path d={`M ${153 + dx} ${expr === "angry" ? 83 : 90} L ${130 + dx} ${expr === "angry" ? 93 : 88}`} />
          </g>
        )}
        {(expr === "sad" || expr === "worried") && (
          <g stroke={INK} strokeWidth={4.5} strokeLinecap="round">
            <path d={`M ${90 + dx} 90 L ${108 + dx} 84`} />
            <path d={`M ${150 + dx} 90 L ${132 + dx} 84`} />
          </g>
        )}
        {expr === "sad" && <path d={`M ${100 + dx} 114 q -7 14 0 20 q 7 -6 0 -20 Z`} fill="#5fb7ff" stroke={INK} strokeWidth={2} />}
        <Mouth e={expr} dx={dx} />
        <Hat c={c} />
      </g>

      {/* Right arm in front with held item inside the glove */}
      {arm(SH_R, rHand, arms.rElbow)}
      {hold !== "none" && (
        <g transform={`translate(${rHand[0]} ${rHand[1]}) rotate(${itemAngle})`}>
          <HeldItem item={hold} flag={holdFlag} />
        </g>
      )}
      {glove(rHand)}
    </g>
  );
};
