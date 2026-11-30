export type LonLat = [number, number];

export type Costume = {
  skin?: string; // face colour
  coat: string; // main body colour
  vest?: string; // front panel colour (omit for none)
  sash?: string; // diagonal sash colour
  belt?: string;
  hat?:
    | "none"
    | "bicorne"
    | "tricorne"
    | "crown"
    | "mahkota"
    | "tophat"
    | "shako"
    | "turban"
    | "yuan_crown"
    | "roman"
    | "fez"
    | "pickelhaube"
    | "kepi"
    | "viking"
    | "mongol"
    | "cap"
    | "wig"
    | "laurel"
    | "headscarf"
    | "pith";
  hatColor?: string;
  plume?: string;
  hair?: "none" | "short" | "long" | "curly" | "bun" | "wig";
  hairColor?: string;
  beard?: "none" | "full" | "moustache" | "goatee";
  beardColor?: string;
  epaulets?: boolean;
  collar?: "none" | "cravat" | "ruff" | "tie" | "kalung";
  cape?: string;
};

export type CastMember = { name: string; costume: Costume };

export type Pose = "idle" | "wave" | "point" | "cheer" | "shock" | "hold" | "fight" | "sad" | "shrug" | "think" | "give";
export type Expr = "smile" | "grin" | "open" | "shock" | "jawdrop" | "sad" | "angry" | "dead" | "smug" | "worried";
export type HoldItem =
  | "none"
  | "sword"
  | "keris"
  | "dao"
  | "nutmeg"
  | "axe"
  | "sprout"
  | "scroll"
  | "moneybag"
  | "baguette"
  | "flag"
  | "musket"
  | "spear"
  | "map"
  | "crown"
  | "goblet"
  | "briefcase"
  | "torch"
  | "dagger"
  | "pointer"
  | "coin"
  | "letter";

export type CharacterInBeat = {
  id: string; // key into story.cast
  at?: LonLat; // map mode: geographic position
  x?: number; // scene mode: 0..1 across the screen
  y?: number; // scene mode: 0..1 ground line (default 0.78)
  moveTo?: LonLat | [number, number]; // map: lon/lat, scene: [x,y]
  moveStart?: number; // seconds from beat start
  moveEnd?: number;
  hop?: boolean; // bouncy walk while moving (default true)
  enter?: number; // seconds from beat start when it pops in
  exit?: number; // seconds from beat start when it pops out
  pose?: Pose;
  poseAt?: { t: number; pose?: Pose; expr?: Expr; hold?: HoldItem; face?: "left" | "right" | "front" }[];
  expr?: Expr;
  face?: "left" | "right" | "front";
  hold?: HoldItem;
  holdFlag?: string; // flag code when hold = "flag"
  size?: number; // 1 = default
  fall?: number; // seconds from beat start: tips over
  tint?: string; // e.g. sick yellow
  bandage?: boolean; // comedic face bandage (e.g. injured envoy)
  bubble?: { text: string; t: number; style?: "cloud" | "speech" | "badge"; dur?: number };
};

export type Highlight = {
  match: string[]; // names to match
  by?: "NAME" | "SUBJECTO" | "PARTOF";
  fill: string;
  label?: string;
  labelAt?: LonLat;
  labelSize?: number;
  flag?: string; // file in public/flags without .svg
  t?: number; // seconds from beat start when it fills in
  pulse?: boolean;
};

export type Route = {
  from: LonLat;
  to: LonLat;
  via?: LonLat; // control point for the curve
  kind: "attack" | "ship" | "trade" | "march" | "line";
  color?: string;
  t0?: number;
  t1?: number;
  label?: string;
  sailFlag?: string; // ship sail colour/flag
  count?: number; // ships in a fleet
};

export type Pin = {
  at: LonLat;
  label?: string;
  icon?: PropIcon;
  t?: number;
  size?: number;
  labelSide?: "left" | "right" | "top" | "bottom";
};

export type PropIcon =
  | "city"
  | "castle"
  | "candi"
  | "capital"
  | "battle"
  | "skull"
  | "coins"
  | "gold"
  | "crown"
  | "cannon"
  | "tent"
  | "fire"
  | "ship"
  | "scroll"
  | "moneybag"
  | "church"
  | "mosque"
  | "pyramid"
  | "tree"
  | "mountain"
  | "wheat"
  | "barrel"
  | "sugar"
  | "check"
  | "cross"
  | "question"
  | "exclaim"
  | "sword"
  | "treaty"
  | "bomb"
  | "plague"
  | "chest"
  | "nutmeg"
  | "stump"
  | "sprout"
  | "skyline";

export type PropInBeat = {
  icon: PropIcon;
  at?: LonLat;
  x?: number;
  y?: number;
  t?: number;
  size?: number;
  moveTo?: LonLat | [number, number];
  moveStart?: number;
  moveEnd?: number;
  label?: string;
  count?: number; // repeat in a small cluster
};

export type Camera = { center: LonLat; zoom: number; move?: number; drift?: number; shake?: number };

export type Beat = {
  start: number; // seconds in the voice-over
  end: number;
  mode?: "map" | "scene" | "card";
  camera?: Camera; // map mode
  env?:
    | "desert"
    | "field"
    | "beach"
    | "sea"
    | "snow"
    | "palace"
    | "pendopo"
    | "yuan_hall"
    | "banda_island"
    | "manhattan_colonial"
    | "manhattan_modern"
    | "treaty_hall"
    | "dark_banda"
    | "battlefield"
    | "city"
    | "forest"
    | "night"
    | "throne"
    | "tent";
  bgImage?: string;
  ambience?: "ocean" | "court" | "jungle" | "battle" | "wind" | "city" | "storm" | "none";
  highlights?: Highlight[];
  routes?: Route[];
  pins?: Pin[];
  characters?: CharacterInBeat[];
  props?: PropInBeat[];
  year?: string;
  dateBadge?: string; // persistent documentary top-left date/location ribbon
  rewind?: boolean;
  title?: string;
  subtitle?: string;
  callout?: { text: string; at?: LonLat; x?: number; y?: number; t?: number; dy?: number };
  clearHighlights?: boolean | string[];
  note?: string;
};

export type Word = { w: string; start: number; end: number };
export type Sfx = { t: number; file: string; gain?: number };

export type Story = {
  title: string;
  fps: number;
  durationSec: number;
  voice?: string;
  voiceGain?: number;
  masterAudio?: string; // pre-mastered studio mix (VO + ducked BGM + ambience + capped SFX)
  music?: string;
  musicGain?: number;
  basemap: string;
  cast: Record<string, CastMember>;
  beats: Beat[];
  words?: Word[];
  sfx?: Sfx[];
  showCaptions?: boolean;
};
