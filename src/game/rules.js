// Ringla – utvärdering, lås, poäng (spec §4, §5)

import { MATCH_CATS, RINGS } from './constants.js';
import { randomTile } from './tiles.js';
import { idxUnder, TOP_ANGLE } from './geometry.js';

// Vilka kategorier delas av alla tre brickorna? Returnerar lista i prioritetsordning.
export function sharedCats(trio, variant) {
  const cats = MATCH_CATS[variant];
  return cats.filter((cat) => trio.every((t) => t[cat] === trio[0][cat]));
}

// Ge tre brickor (ett per ring) för segmentindex-trippel.
export function trioAt(board, indices) {
  return board.map((ringTiles, ri) => ringTiles[indices[ri]]);
}

// Segmentindex per ring under en given skärmvinkel, med varje rings rotation.
export function indicesUnderAngle(angle, rotations) {
  return RINGS.map((ring, ri) => idxUnder(angle, rotations[ri], ring.segments));
}

// Segmentindex per ring på den fasta linjen kl 12 (variant 2).
export function indicesOnLine(rotations) {
  return indicesUnderAngle(TOP_ANGLE, rotations);
}

// Utvärdera en trio. locks = { catKey: dragKvar }. Returnerar resultat.
export function evaluate(trio, variant, locks) {
  const shared = sharedCats(trio, variant);
  const unlocked = shared.filter((cat) => !locks[cat] || locks[cat] <= 0);

  if (shared.length === 0) {
    return { hit: false, reason: 'nomatch', cat: null };
  }
  if (unlocked.length === 0) {
    // Delade kategorier finns men alla är låsta.
    return { hit: false, reason: 'locked', cat: null };
  }
  // Första olåsta matchande kategori enligt prioritet.
  return { hit: true, reason: 'hit', cat: unlocked[0] };
}

// Räkna ner alla aktiva lås med 1 (efter ett drag som gav poäng).
export function tickLocks(locks) {
  const next = {};
  for (const [cat, life] of Object.entries(locks)) {
    if (life - 1 > 0) next[cat] = life - 1;
  }
  return next;
}

// Bildar tron någon giltig serie (i någon matchbar kategori, oavsett lås)?
export function trioHasAnyMatch(trio, variant) {
  return sharedCats(trio, variant).length > 0;
}

// Slumpa om en trio (variant 2) tills den INTE bildar giltig serie. Max 30 försök.
export function reslotNoMatch(variant, maxTries = 30) {
  let trio;
  for (let i = 0; i < maxTries; i++) {
    trio = [randomTile(variant), randomTile(variant), randomTile(variant)];
    if (!trioHasAnyMatch(trio, variant)) return trio;
  }
  return trio; // ge upp efter maxTries – acceptabelt enligt spec
}

// Kontroll: innehåller linjen kl 12 en giltig serie? (för startbräde-check, v2)
export function lineHasMatch(board, rotations, variant) {
  const idx = indicesOnLine(rotations);
  return trioHasAnyMatch(trioAt(board, idx), variant);
}
