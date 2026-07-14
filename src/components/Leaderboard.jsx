// Ringla – topplista + namninmatning (spec §6)
import { useState } from 'react';
import { fmtTime } from './Hud.jsx';

// Visa ett score beroende på variant.
function fmtScore(score, variant) {
  if (variant === 1) return fmtTime(score);
  return Number.isInteger(score) ? String(score) : score.toFixed(1).replace('.', ',');
}

function Board({ variant, list, highlightIdx }) {
  return (
    <div className="board">
      <h4>{variant === 1 ? 'Roterande' : 'Tempo'}</h4>
      {list.length === 0 ? (
        <div className="empty">Inga resultat än</div>
      ) : (
        <ol>
          {list.map((e, i) => (
            <li key={i} className={highlightIdx === i ? 'me' : ''}>
              <span className="nm">
                <span className="rank tnum">{i + 1}</span>
                {e.name}
              </span>
              <span className="sc tnum">{fmtScore(e.score, variant)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default function Leaderboard({
  boards, // { v1:[], v2:[] }
  qualified = false, // om spelaren just kvalade in
  variant, // aktuell variant för highscore-inmatning
  onSave, // (name) => void
  savedIdx = null, // index i aktuell varints lista att highlighta
}) {
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);

  const submit = () => {
    onSave(name.trim());
    setSaved(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {qualified && !saved && (
        <>
          <div className="hs-badge">🏆 Topp 5!</div>
          <div className="name-input">
            <input
              type="text"
              maxLength={12}
              placeholder="Ditt namn"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
            />
            <button className="btn" style={{ flex: '0 0 auto', padding: '13px 20px' }} onClick={submit}>
              Spara
            </button>
          </div>
          <div className="hint">Max 12 tecken · tomt blir "Anonym"</div>
        </>
      )}
      <div className="boards">
        <Board variant={1} list={boards.v1 || []} highlightIdx={variant === 1 ? savedIdx : null} />
        <Board variant={2} list={boards.v2 || []} highlightIdx={variant === 2 ? savedIdx : null} />
      </div>
    </div>
  );
}
