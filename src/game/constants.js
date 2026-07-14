// Ringla – speldefinitioner (spec §2, §3, §5, §10)

// ---- Geometri: navet + tre ringar ----
export const HUB_R = 44; // spec-nav (behålls för geometri-referens)
export const HUB_VIS_R = 60; // navets synliga radie (linje/streck utgår härifrån)

// Touch-tuning (viewBox-enheter):
// NAV_TAP_R  – generös träffzon för LÅS IN (v2) och för att starta streck (v1).
//              Större än den synliga navcirkeln så kanttryck registreras.
// STREAK_LOCK_R – i v1 låses riktningen först när fingret dragits ut hit,
//              vilket ger gott om utrymme att sikta innan draget utvärderas.
export const NAV_TAP_R = 66;
export const STREAK_LOCK_R = 100;

// Ringarna, ordnade inre → yttre. rot = grader/sekund i variant 1.
export const RINGS = [
  { key: 'inner', segments: 6, rInner: 54, rOuter: 108, sym: 16, rot: 8 },
  { key: 'mid', segments: 8, rInner: 114, rOuter: 168, sym: 14, rot: -12 },
  { key: 'outer', segments: 12, rInner: 174, rOuter: 228, sym: 12, rot: -5 },
];

export const RING_COUNT = RINGS.length;
export const VIEWBOX = '-240 -240 480 480';

// ---- Brickattribut (spec §3) ----
export const BG_COLORS = [
  { key: 'mint', value: '#DCEFE4' },
  { key: 'rosa', value: '#F2CFDB' },
  { key: 'sand', value: '#F5EAD3' },
  { key: 'bl50', value: '#DCE8F6' },
];

export const SHAPES = ['circle', 'star', 'square', 'triangle'];

export const SYM_COLORS = [
  { key: 'red', value: '#C0392B' },
  { key: 'blue', value: '#1F4E9C' },
  { key: 'orange', value: '#E67E22' },
  { key: 'green', value: '#1E7D4E' },
];

export const FILLS = ['solid', 'outline', 'stripe', 'dot'];

// Kategorier som kan matcha, i prioritetsordning bg → shape → symColor → fill.
// Variant 1 använder de tre första (fill alltid solid). Variant 2 använder alla.
export const CATEGORIES = [
  { key: 'bg', label: 'bakgrund' },
  { key: 'shape', label: 'symbol' },
  { key: 'symColor', label: 'färg' },
  { key: 'fill', label: 'fyllning' },
];

export const CAT_LABEL = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c.label]),
);

// Antal matchbara kategorier per variant
export const MATCH_CATS = {
  1: ['bg', 'shape', 'symColor'],
  2: ['bg', 'shape', 'symColor', 'fill'],
};

// Kategorilåsets livslängd (i drag) per variant
export const LOCK_LIFE = { 1: 1, 2: 2 };

// ---- Variant 1: pool ----
export const V1_POOL_START = 30; // 10 omgångar à 3

// ---- Variant 2: tidsschema (spec §5) ----
// Nyckel = omgångsnummer där tiden ändras; värde = sekunder. Konstant 2 s efter.
const V2_SCHEDULE = [
  [2, 10.0],
  [3, 9.0],
  [4, 8.0],
  [5, 7.5],
  [6, 7.0],
  [8, 6.5],
  [10, 6.0],
  [12, 5.5],
  [15, 5.0],
  [20, 4.5],
  [30, 4.0],
  [40, 3.5],
  [50, 3.0],
  [75, 2.5],
  [100, 2.0],
];

// Returnerar omgångstiden (sekunder) för omgång n (1-indexerad).
export function roundTime(round) {
  // Omgång 1 använder samma som schemats första post (10 s).
  let t = V2_SCHEDULE[0][1];
  for (const [r, sec] of V2_SCHEDULE) {
    if (round >= r) t = sec;
    else break;
  }
  return t;
}
