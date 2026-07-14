// Ringla – symbolritning: form × fyllning × färg (spec §3)

import { SYM_COLORS } from '../game/constants.js';

const colorOf = (key) => SYM_COLORS.find((c) => c.key === key)?.value ?? '#000';

// Punkter för en stjärna (5 uddar) centrerad i origo.
function starPoints(R) {
  const inner = R * 0.42;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? R : inner;
    const a = (-90 + i * 36) * (Math.PI / 180);
    pts.push(`${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

function trianglePoints(R) {
  const r = R * 1.14;
  return [-90, 30, 150]
    .map((deg) => {
      const a = deg * (Math.PI / 180);
      return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
    })
    .join(' ');
}

// Fyllnings-/streckattribut för en given fill-typ.
function paint(fill, color) {
  switch (fill) {
    case 'outline':
      return { fill: 'none', stroke: color };
    case 'stripe':
      return { fill: `url(#p-stripe-${colorKey(color)})`, stroke: color };
    case 'dot':
      return { fill: `url(#p-dot-${colorKey(color)})`, stroke: color };
    case 'solid':
    default:
      return { fill: color, stroke: 'none' };
  }
}

const colorKey = (value) => SYM_COLORS.find((c) => c.value === value)?.key ?? 'red';

// Renderar EN symbol (upprätt, centrerad i origo). size = ringens symbolstorlek.
export default function Symbol({ tile, size }) {
  const color = colorOf(tile.symColor);
  const p = paint(tile.fill, color);
  const isPattern = tile.fill === 'stripe' || tile.fill === 'dot';
  const sw = tile.fill === 'outline' ? Math.max(2.4, size * 0.2) : isPattern ? 1.5 : 0;
  const common = {
    fill: p.fill,
    stroke: p.stroke,
    strokeWidth: sw,
    strokeLinejoin: 'round',
  };

  switch (tile.shape) {
    case 'circle':
      return <circle r={size * 0.92} {...common} />;
    case 'square': {
      const h = size * 0.9;
      return <rect x={-h} y={-h} width={2 * h} height={2 * h} rx={size * 0.16} {...common} />;
    }
    case 'triangle':
      return <polygon points={trianglePoints(size)} {...common} />;
    case 'star':
      return <polygon points={starPoints(size)} {...common} />;
    default:
      return null;
  }
}

// Definitioner för mönsterfyllningar (en gång per hjul).
export function PatternDefs() {
  return (
    <defs>
      {SYM_COLORS.map(({ key, value }) => (
        <g key={key}>
          {/* Randigt: 6×6, 45°, 3 px band, transparent mellanrum */}
          <pattern
            id={`p-stripe-${key}`}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="3" height="6" fill={value} />
          </pattern>
          {/* Prickigt: 7×7, r=1,7 */}
          <pattern
            id={`p-dot-${key}`}
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="3.5" cy="3.5" r="1.7" fill={value} />
          </pattern>
        </g>
      ))}
    </defs>
  );
}
