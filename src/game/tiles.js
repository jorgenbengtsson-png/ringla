// Ringla – brickslumpning + no-auto-match-garanti (spec §3, §4.7, §5.6, §5.8)

import { BG_COLORS, SHAPES, SYM_COLORS, FILLS, RINGS } from './constants.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// En slumpad bricka. I variant 1 tvingas fill = 'solid'.
export function randomTile(variant) {
  return {
    bg: pick(BG_COLORS).key,
    shape: pick(SHAPES),
    symColor: pick(SYM_COLORS).key,
    fill: variant === 1 ? 'solid' : pick(FILLS),
  };
}

// Board = array (per ring) av segmentbrickor.
export function makeBoard(variant) {
  return RINGS.map((ring) =>
    Array.from({ length: ring.segments }, () => randomTile(variant)),
  );
}

// Ersätt de tre brickorna på angivna segmentindex (ett per ring) med nya.
export function replaceTrio(board, indices, variant) {
  return board.map((ringTiles, ri) =>
    ringTiles.map((tile, si) =>
      si === indices[ri] ? randomTile(variant) : tile,
    ),
  );
}
