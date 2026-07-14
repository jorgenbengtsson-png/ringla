// Ringla – HUD-rad + nedräkningsstapel (spec §4, §5)

// Formatera tid m:ss,t (0,1 s-upplösning) för variant 1.
export function fmtTime(totalMs) {
  const t = Math.max(0, totalMs);
  const m = Math.floor(t / 60000);
  const s = Math.floor((t % 60000) / 1000);
  const tenths = Math.floor((t % 1000) / 100);
  return `${m}:${String(s).padStart(2, '0')},${tenths}`;
}

export function HudV1({ elapsedMs, tilesLeft }) {
  return (
    <div className="hud-row">
      <span className="tnum">Tid {fmtTime(elapsedMs)}</span>
      <span className="tnum">Brickor kvar: {tilesLeft}</span>
    </div>
  );
}

export function HudV2({ round, score, timeLeft }) {
  const scoreStr = Number.isInteger(score) ? String(score) : score.toFixed(1).replace('.', ',');
  return (
    <div className="hud-row">
      <span className="tnum">Omgång {round}</span>
      <span className="tnum">Poäng: {scoreStr}</span>
      <span className="tnum">{timeLeft.toFixed(1).replace('.', ',')} s</span>
    </div>
  );
}

// Nedräkningsstapel: grön, röd under 25 %.
export function Countdown({ frac }) {
  const pct = Math.max(0, Math.min(1, frac));
  const low = pct <= 0.25;
  return (
    <div className="countdown">
      <div className={`countdown-fill${low ? ' low' : ''}`} style={{ width: `${pct * 100}%` }} />
    </div>
  );
}
