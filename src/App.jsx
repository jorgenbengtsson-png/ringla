import { useState, useRef, useEffect, useCallback } from 'react';
import { RINGS, NAV_TAP_R, STREAK_LOCK_R, LOCK_LIFE, CAT_LABEL, V1_POOL_START, roundTime } from './game/constants.js';
import { makeBoard, randomTile } from './game/tiles.js';
import {
  evaluate,
  tickLocks,
  trioAt,
  indicesUnderAngle,
  indicesOnLine,
  reslotNoMatch,
  lineHasMatch,
} from './game/rules.js';
import { mod360 } from './game/geometry.js';
import { scoreStore, qualifies, betterFirst } from './api/scoreStore.js';

import Wheel from './components/Wheel.jsx';
import { HubV1, HubV2 } from './components/Hub.jsx';
import CategoryPanel from './components/CategoryPanel.jsx';
import { HudV1, HudV2, Countdown, fmtTime } from './components/Hud.jsx';
import StartScreen from './components/StartScreen.jsx';
import Leaderboard from './components/Leaderboard.jsx';

const ZERO_ROT = [0, 0, 0];
const TOP_ANGLE = 270;

// Vilken ring ligger radien r i? Returnerar 0/1/2 eller -1 (nav / utanför).
function ringAtRadius(r) {
  for (let i = 0; i < RINGS.length; i++) {
    if (r >= RINGS[i].rInner && r <= RINGS[i].rOuter) return i;
  }
  return -1;
}

// Kortaste vinkelskillnad (grader) i [-180,180].
const shortDelta = (a, b) => ((a - b + 540) % 360) - 180;

// Bygg ett v2-startbräde där linjen kl 12 inte har någon giltig serie.
function makeV2Board() {
  let board = makeBoard(2);
  let guard = 0;
  while (lineHasMatch(board, ZERO_ROT, 2) && guard++ < 40) {
    const idx = indicesOnLine(ZERO_ROT);
    const trio = reslotNoMatch(2);
    board = board.map((ring, ri) => ring.map((t, si) => (si === idx[ri] ? trio[ri] : t)));
  }
  return board;
}

export default function App() {
  const [variant, setVariant] = useState(1);
  const [phase, setPhase] = useState('idle'); // idle | playing | done
  const [board, setBoard] = useState(() => makeBoard(1));
  const [rotations, setRotations] = useState(ZERO_ROT);
  const [locks, setLocks] = useState({});
  const [flash, setFlash] = useState(null);
  const [blink, setBlink] = useState(null);
  const [streak, setStreak] = useState(null);

  // v1
  const [tilesLeft, setTilesLeft] = useState(V1_POOL_START);
  const [elapsedMs, setElapsedMs] = useState(0);
  // v2
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(roundTime(1));

  // highscore
  const [boards, setBoards] = useState({ v1: [], v2: [] });
  const [showBoard, setShowBoard] = useState(false);
  const [qualified, setQualified] = useState(false);
  const [savedIdx, setSavedIdx] = useState(null);

  // refs för handlers/rAF
  const rotRef = useRef(rotations);
  const boardRef = useRef(board);
  const locksRef = useRef(locks);
  const phaseRef = useRef(phase);
  const startRef = useRef(0); // starttid (v1 spin + timer)
  const roundStartRef = useRef(0); // v2 omgångens start
  const roundDurRef = useRef(roundTime(1));
  const timeoutHandledRef = useRef(false);
  const dragRef = useRef(null); // { kind, ring, lastAngle, locked }
  useEffect(() => void (rotRef.current = rotations), [rotations]);
  useEffect(() => void (boardRef.current = board), [board]);
  useEffect(() => void (locksRef.current = locks), [locks]);
  useEffect(() => void (phaseRef.current = phase), [phase]);

  const flashId = useRef(0);
  const showFlash = useCallback((text, kind) => {
    flashId.current += 1;
    setFlash({ text, kind, id: flashId.current });
  }, []);

  const doBlink = useCallback((indices) => {
    setBlink(indices);
    setTimeout(() => setBlink(null), 850);
  }, []);

  // ---- ladda topplista + polling (spec §6) ----
  useEffect(() => {
    let alive = true;
    const refresh = () => scoreStore.load().then((d) => alive && setBoards(d));
    refresh();
    const iv = setInterval(refresh, 15000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, []);

  // ---- v1 rAF: kontinuerlig rotation + uppåträknande timer ----
  useEffect(() => {
    if (phase !== 'playing' || variant !== 1) return;
    let raf;
    const tick = () => {
      const t = performance.now();
      const el = t - startRef.current;
      setElapsedMs(el);
      const rot = RINGS.map((r) => (r.rot * el) / 1000);
      setRotations(rot);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, variant]);

  // ---- v2 rAF: nedräkning ----
  useEffect(() => {
    if (phase !== 'playing' || variant !== 2) return;
    let raf;
    const tick = () => {
      const left = roundDurRef.current - (performance.now() - roundStartRef.current) / 1000;
      if (left <= 0) {
        setTimeLeft(0);
        if (!timeoutHandledRef.current) {
          timeoutHandledRef.current = true;
          handleTimeout();
        }
        return;
      }
      setTimeLeft(left);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, variant, round]);

  // ---- starta spel ----
  const startGame = () => {
    setLocks({});
    locksRef.current = {};
    setFlash(null);
    setBlink(null);
    setStreak(null);
    setSavedIdx(null);
    setQualified(false);
    dragRef.current = null;
    if (variant === 1) {
      const b = makeBoard(1);
      setBoard(b);
      boardRef.current = b;
      setTilesLeft(V1_POOL_START);
      setElapsedMs(0);
      setRotations(ZERO_ROT);
      startRef.current = performance.now();
    } else {
      const b = makeV2Board();
      setBoard(b);
      boardRef.current = b;
      setRotations(ZERO_ROT);
      rotRef.current = ZERO_ROT;
      setRound(1);
      setScore(0);
      roundDurRef.current = roundTime(1);
      setTimeLeft(roundDurRef.current);
      roundStartRef.current = performance.now();
      timeoutHandledRef.current = false;
    }
    setPhase('playing');
  };

  const switchVariant = (v) => {
    setVariant(v);
    setPhase('idle');
    setShowBoard(false);
    const b = makeBoard(v);
    setBoard(b);
    boardRef.current = b;
    setRotations(ZERO_ROT);
    setLocks({});
    setTilesLeft(V1_POOL_START);
    setElapsedMs(0);
    setRound(1);
    setScore(0);
    setTimeLeft(roundTime(1));
  };

  // ---- gemensam poäng-applicering av lås ----
  const applyLockOnScore = (cat) => {
    const next = tickLocks(locksRef.current);
    next[cat] = LOCK_LIFE[variant];
    locksRef.current = next;
    setLocks(next);
  };

  // ================= VARIANT 1 =================
  const evalV1 = (angle) => {
    const rot = RINGS.map((r) => (r.rot * (performance.now() - startRef.current)) / 1000);
    const idx = indicesUnderAngle(angle, rot);
    const trio = trioAt(boardRef.current, idx);
    const res = evaluate(trio, 1, locksRef.current);
    setStreak(angle);
    setTimeout(() => setStreak(null), 320);

    if (res.hit) {
      showFlash(`Poäng – ${CAT_LABEL[res.cat]}!`, 'good');
      applyLockOnScore(res.cat);
      // ersätt de tre brickorna
      const nb = boardRef.current.map((ring, ri) =>
        ring.map((t, si) => (si === idx[ri] ? randomTile(1) : t)),
      );
      boardRef.current = nb;
      setBoard(nb);
      const left = tilesLeft - 3;
      setTilesLeft(left);
      if (left <= 0) finishV1();
    } else {
      doBlink(idx);
      showFlash(res.reason === 'locked' ? 'Kategorin är låst!' : 'Ingen matchning', 'bad');
    }
  };

  const finishV1 = () => {
    const finalMs = performance.now() - startRef.current;
    setElapsedMs(finalMs);
    endGame(1, finalMs);
  };

  // ================= VARIANT 2 =================
  const lockIn = () => {
    const idx = indicesOnLine(rotRef.current);
    const trio = trioAt(boardRef.current, idx);
    const res = evaluate(trio, 2, locksRef.current);
    if (res.hit) {
      scoreRoundV2(res.cat, idx, 1, `Poäng – ${CAT_LABEL[res.cat]} (+1 p)`);
    } else {
      doBlink(idx);
      showFlash(res.reason === 'locked' ? 'Kategorin är låst!' : 'Ingen matchning', 'bad');
    }
  };

  const handleTimeout = () => {
    const idx = indicesOnLine(rotRef.current);
    const trio = trioAt(boardRef.current, idx);
    const res = evaluate(trio, 2, locksRef.current);
    if (res.hit) {
      scoreRoundV2(res.cat, idx, 0.5, `Safe – ${CAT_LABEL[res.cat]} (+0,5 p)`);
    } else {
      showFlash('Tiden ute!', 'bad');
      endGame(2, score);
    }
  };

  // Poäng i v2: uppdatera poäng/lås, ersätt trio (no-match), starta nästa omgång.
  const scoreRoundV2 = (cat, idx, pts, msg) => {
    showFlash(msg, 'good');
    const newScore = score + pts;
    setScore(newScore);
    applyLockOnScore(cat);
    const trio = reslotNoMatch(2);
    const nb = boardRef.current.map((ring, ri) =>
      ring.map((t, si) => (si === idx[ri] ? trio[ri] : t)),
    );
    boardRef.current = nb;
    setBoard(nb);
    const nextRound = round + 1;
    setRound(nextRound);
    roundDurRef.current = roundTime(nextRound);
    roundStartRef.current = performance.now();
    timeoutHandledRef.current = false;
    setTimeLeft(roundDurRef.current);
  };

  // ================= slut / highscore =================
  const endGame = async (v, result) => {
    setPhase('done');
    dragRef.current = null;
    // hämta senaste listan innan kvalcheck (spec §6)
    const fresh = await scoreStore.load();
    setBoards(fresh);
    const list = fresh[`v${v}`] || [];
    setQualified(qualifies(list, result, v));
  };

  const saveScore = async (name) => {
    const result = variant === 1 ? elapsedMs : score;
    const data = await scoreStore.save({ variant, name, score: result });
    setBoards(data);
    const list = data[`v${variant}`] || [];
    const sorted = [...list].sort(betterFirst(variant));
    const idx = sorted.findIndex((e) => e.score === result && (e.name === (name || 'Anonym').slice(0, 12)));
    setSavedIdx(idx >= 0 ? idx : null);
    setQualified(false);
  };

  // ================= pekhantering =================
  const onDown = (pt) => {
    if (phase !== 'playing') return;
    if (variant === 1) {
      if (pt.r < NAV_TAP_R) {
        dragRef.current = { kind: 'streak', locked: false };
      } else {
        dragRef.current = null;
        showFlash('Börja i mitten', 'bad');
      }
    } else {
      if (pt.r < NAV_TAP_R) {
        dragRef.current = { kind: 'nav' };
      } else {
        const ring = ringAtRadius(pt.r);
        if (ring >= 0) dragRef.current = { kind: 'spin', ring, lastAngle: pt.angle };
      }
    }
  };

  const onMove = (pt) => {
    const d = dragRef.current;
    if (!d || phase !== 'playing') return;
    if (variant === 1) {
      if (d.kind === 'streak' && !d.locked && pt.r >= STREAK_LOCK_R) {
        d.locked = true;
        evalV1(pt.angle);
      }
    } else if (d.kind === 'spin') {
      const delta = shortDelta(pt.angle, d.lastAngle);
      d.lastAngle = pt.angle;
      const next = rotRef.current.slice();
      next[d.ring] = mod360(next[d.ring] + delta);
      rotRef.current = next;
      setRotations(next);
    }
  };

  const onUp = (pt) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || phase !== 'playing') return;
    if (variant === 2 && d.kind === 'nav' && pt.r < NAV_TAP_R) {
      lockIn();
    }
    // v2 spin-släpp utvärderar inte (spec §5.3); v1 släpp i nav = avbrutet.
  };

  // ================= härledda värden för render =================
  const lineMarks = variant === 2 && phase !== 'idle' ? indicesOnLine(rotations) : null;
  const hub =
    variant === 1 ? HubV1({ locks }) : HubV2({ timeLeft: phase === 'idle' ? roundTime(1) : timeLeft });
  const frac = variant === 2 ? timeLeft / roundDurRef.current : 1;

  return (
    <div className="app">
      <div className="brand">Ringla</div>

      <div className="variant-switch">
        <button className={variant === 1 ? 'active' : ''} onClick={() => switchVariant(1)}>
          Variant 1 · Roterande
        </button>
        <button className={variant === 2 ? 'active' : ''} onClick={() => switchVariant(2)}>
          Variant 2 · Tempo
        </button>
      </div>

      {variant === 1 ? (
        <HudV1 elapsedMs={elapsedMs} tilesLeft={tilesLeft} />
      ) : (
        <>
          <HudV2 round={round} score={score} timeLeft={phase === 'idle' ? roundTime(1) : timeLeft} />
          <CategoryPanel locks={locks} />
          <Countdown frac={frac} />
        </>
      )}

      <Wheel
        board={board}
        rotations={rotations}
        dimmed={phase === 'idle'}
        showLine={variant === 2}
        lineMarks={lineMarks}
        blink={blink}
        streak={streak}
        hubContent={hub.node}
        hubClass={hub.className}
        flash={flash}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
      />

      {phase === 'idle' && !showBoard && (
        <StartScreen variant={variant} onStart={startGame} onLeaderboard={() => setShowBoard(true)} />
      )}

      {phase === 'done' && (
        <div className="overlay">
          <div className="panel">
            <h2>{variant === 1 ? 'Klart!' : 'Tiden ute!'}</h2>
            <div className="result-line tnum">
              {variant === 1 ? `Tid: ${fmtTime(elapsedMs)}` : `Poäng: ${Number.isInteger(score) ? score : score.toFixed(1).replace('.', ',')}`}
            </div>
            <Leaderboard
              boards={boards}
              qualified={qualified}
              variant={variant}
              onSave={saveScore}
              savedIdx={savedIdx}
            />
            <div className="btn-row">
              <button className="btn secondary" onClick={() => switchVariant(variant)}>
                Spela igen
              </button>
            </div>
          </div>
        </div>
      )}

      {showBoard && phase !== 'done' && (
        <div className="overlay" onClick={() => setShowBoard(false)}>
          <div className="panel" onClick={(e) => e.stopPropagation()}>
            <h2>Topplista</h2>
            <Leaderboard boards={boards} variant={variant} onSave={() => {}} />
            <button className="btn secondary" onClick={() => setShowBoard(false)}>
              Stäng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
