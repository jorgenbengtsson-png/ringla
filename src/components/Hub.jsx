// Ringla – navets innehåll: låsdisplay (v1) / LÅS IN + tid (v2)
import { CAT_LABEL } from '../game/constants.js';
import CatIcon from './CatIcon.jsx';

// Första aktiva låset (för v1-navets display)
function firstLock(locks) {
  const active = Object.entries(locks).filter(([, life]) => life > 0);
  return active.length ? active[0][0] : null;
}

export function HubV1({ locks }) {
  const cat = firstLock(locks);
  if (!cat) {
    return { className: '', node: <span className="hub-cta">dra härifrån</span> };
  }
  return {
    className: 'locked',
    node: (
      <>
        <div className="hub-lock-icon">
          <CatIcon cat={cat} locked />
        </div>
        <span className="hub-lock-label">{CAT_LABEL[cat]}</span>
      </>
    ),
  };
}

export function HubV2({ timeLeft }) {
  return {
    className: 'armed',
    node: (
      <>
        <span className="hub-time tnum">{timeLeft.toFixed(1).replace('.', ',')}</span>
        <span className="hub-lasin">LÅS IN</span>
      </>
    ),
  };
}
