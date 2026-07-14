// Ringla – SVG-hjulet: segment, symboler, linje, blink, streck + pekhantering
import { useRef, useEffect, useCallback } from 'react';
import { RINGS, HUB_VIS_R, VIEWBOX, BG_COLORS } from '../game/constants.js';
import { segPath, polar, segCenter, clientToView, radiusOf, angleOf } from '../game/geometry.js';
import Symbol, { PatternDefs } from './Symbol.jsx';

const bgOf = (key) => BG_COLORS.find((c) => c.key === key)?.value ?? '#fff';
const SEG_STROKE = '#14161d';

export default function Wheel({
  board,
  rotations, // [inner, mid, outer] grader
  dimmed = false,
  showLine = false, // v2 streckad linje kl 12
  lineMarks = null, // [i0,i1,i2] segmentindex på linjen → vit kant
  blink = null, // [i0,i1,i2] → röd puls
  streak = null, // skärmvinkel (grader) → vitt streck-flash (v1)
  hubContent = null,
  hubClass = '',
  flash = null, // { text, kind:'good'|'bad', id }
  onPointerDown,
  onPointerMove,
  onPointerUp,
}) {
  const wrapRef = useRef(null);

  // Non-passiva touch-lyssnare som stoppar scroll/gunga (spec §9).
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const stop = (e) => e.preventDefault();
    el.addEventListener('touchstart', stop, { passive: false });
    el.addEventListener('touchmove', stop, { passive: false });
    return () => {
      el.removeEventListener('touchstart', stop);
      el.removeEventListener('touchmove', stop);
    };
  }, []);

  const toPt = useCallback((e) => {
    const [x, y] = clientToView(e, wrapRef.current);
    return { x, y, r: radiusOf(x, y), angle: angleOf(x, y) };
  }, []);

  // Pekhanterare OCH pointer-capture ligger på samma element (wrap-div:en).
  // Annars slutar pointermove nå hanteraren efter setPointerCapture, vilket
  // gör att t.ex. ringvridningen bara flyttar sig ett steg i taget.
  const handleDown = useCallback(
    (e) => {
      try {
        wrapRef.current?.setPointerCapture?.(e.pointerId);
      } catch {
        /* pointer kan sakna aktiv capture – ignorera */
      }
      onPointerDown?.(toPt(e));
    },
    [onPointerDown, toPt],
  );
  const handleMove = useCallback((e) => onPointerMove?.(toPt(e)), [onPointerMove, toPt]);
  const handleUp = useCallback(
    (e) => {
      onPointerUp?.(toPt(e));
      try {
        wrapRef.current?.releasePointerCapture?.(e.pointerId);
      } catch {
        /* redan släppt – ignorera */
      }
    },
    [onPointerUp, toPt],
  );

  return (
    <div
      className={`wheel-wrap${dimmed ? ' idle' : ''}`}
      ref={wrapRef}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
    >
      <svg viewBox={VIEWBOX}>
        <PatternDefs />

        {RINGS.map((ring, ri) => {
          const seg = 360 / ring.segments;
          const rMid = (ring.rInner + ring.rOuter) / 2;
          return (
            <g key={ring.key} transform={`rotate(${rotations[ri]})`}>
              {board[ri].map((tile, si) => {
                const marked = lineMarks && lineMarks[ri] === si;
                return (
                  <path
                    key={si}
                    d={segPath(ring.rInner, ring.rOuter, si * seg, (si + 1) * seg)}
                    fill={bgOf(tile.bg)}
                    stroke={marked ? '#fff' : SEG_STROKE}
                    strokeWidth={marked ? 4 : 2.5}
                  />
                );
              })}
              {/* Röd blink-overlay på de utvärderade segmenten */}
              {blink && blink[ri] != null && (
                <path
                  key={`blink-${blink[ri]}`}
                  d={segPath(ring.rInner, ring.rOuter, blink[ri] * seg, (blink[ri] + 1) * seg)}
                  fill="#C0392B"
                  stroke="none"
                  className="seg-blink"
                />
              )}
            </g>
          );
        })}

        {/* Symbollager: upprätta symboler placerade efter skärmvinkel */}
        <g>
          {RINGS.map((ring, ri) => {
            const rMid = (ring.rInner + ring.rOuter) / 2;
            return board[ri].map((tile, si) => {
              const screenAngle = segCenter(si, ring.segments) + rotations[ri];
              const [cx, cy] = polar(rMid, screenAngle);
              return (
                <g key={`${ri}-${si}`} transform={`translate(${cx} ${cy})`}>
                  <Symbol tile={tile} size={ring.sym} />
                </g>
              );
            });
          })}
        </g>

        {/* v2: streckad linje kl 12 (uppåt) */}
        {showLine && (
          <line
            x1="0"
            y1={-HUB_VIS_R}
            x2="0"
            y2={-RINGS[RINGS.length - 1].rOuter}
            stroke="#fff"
            strokeWidth="3"
            strokeDasharray="6 7"
            strokeLinecap="round"
            opacity="0.9"
          />
        )}

        {/* v1: vitt streck-flash i låst riktning */}
        {streak != null &&
          (() => {
            const [x2, y2] = polar(RINGS[RINGS.length - 1].rOuter, streak);
            const [x1, y1] = polar(HUB_VIS_R, streak);
            return (
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#fff"
                strokeWidth="6"
                strokeLinecap="round"
                className="streak"
              />
            );
          })()}
      </svg>

      {/* Nav (HTML-overlay, pointer-events av → pekning når wrap-div:en) */}
      <div className={`hub ${hubClass}`}>{hubContent}</div>

      {flash && (
        <div key={flash.id} className={`flash-text flash-anim ${flash.kind}`}>
          {flash.text}
        </div>
      )}
    </div>
  );
}
