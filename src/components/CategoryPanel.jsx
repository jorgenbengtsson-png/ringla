// Ringla – v2-kategoripanel: fyra chips, låst = grå + kryss + räknarbadge (spec §5)
import { CATEGORIES } from '../game/constants.js';
import CatIcon from './CatIcon.jsx';

export default function CategoryPanel({ locks }) {
  return (
    <div className="cat-panel">
      {CATEGORIES.map((c) => {
        const life = locks[c.key] || 0;
        const locked = life > 0;
        return (
          <div key={c.key} className={`cat-chip${locked ? ' locked' : ''}`}>
            {locked && <span className="cat-badge tnum">{life}</span>}
            <div className="cat-icon">
              <CatIcon cat={c.key} locked={locked} />
            </div>
            <span className="cat-label">{c.label}</span>
          </div>
        );
      })}
    </div>
  );
}
