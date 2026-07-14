// Ringla – mini-ikoner per kategori (bakgrund/symbol/färg/fyllning)
// Används i navets låsdisplay (v1) och kategoripanelen (v2).

export default function CatIcon({ cat, locked = false }) {
  const g = locked ? '#8a8f9d' : null; // gråton vid lås
  return (
    <svg viewBox="0 0 32 32" width="100%" height="100%" style={{ display: 'block' }}>
      {cat === 'bg' && <BgIcon grey={g} />}
      {cat === 'shape' && <ShapeIcon grey={g} />}
      {cat === 'symColor' && <ColorIcon grey={g} />}
      {cat === 'fill' && <FillIcon grey={g} />}
      {locked && <Slash />}
    </svg>
  );
}

// Bakgrund: tvåfärgad rundad ruta (pastellhalvor)
function BgIcon({ grey }) {
  return (
    <g>
      <clipPath id="bgclip">
        <rect x="6" y="7" width="20" height="18" rx="5" />
      </clipPath>
      <g clipPath="url(#bgclip)">
        <rect x="6" y="7" width="10" height="18" fill={grey ? '#4a4f5d' : '#DCEFE4'} />
        <rect x="16" y="7" width="10" height="18" fill={grey ? '#6a6f7d' : '#F2CFDB'} />
      </g>
      <rect x="6" y="7" width="20" height="18" rx="5" fill="none" stroke={grey || '#3a3f4d'} strokeWidth="1.5" />
    </g>
  );
}

// Symbol: en stjärna
function ShapeIcon({ grey }) {
  const R = 11;
  const inner = R * 0.42;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? R : inner;
    const a = (-90 + i * 36) * (Math.PI / 180);
    pts.push(`${16 + r * Math.cos(a)},${16 + r * Math.sin(a)}`);
  }
  return <polygon points={pts.join(' ')} fill={grey || '#c9cdd6'} />;
}

// Färg: fyrfärgad färgcirkel
function ColorIcon({ grey }) {
  if (grey) return <circle cx="16" cy="16" r="11" fill="#5a5f6d" />;
  const quads = [
    ['#C0392B', 0, 90],
    ['#1F4E9C', 90, 180],
    ['#E67E22', 180, 270],
    ['#1E7D4E', 270, 360],
  ];
  const pol = (deg) => [16 + 11 * Math.cos((deg * Math.PI) / 180), 16 + 11 * Math.sin((deg * Math.PI) / 180)];
  return (
    <g>
      {quads.map(([c, a0, a1], i) => {
        const [x0, y0] = pol(a0);
        const [x1, y1] = pol(a1);
        return <path key={i} d={`M16 16 L${x0} ${y0} A11 11 0 0 1 ${x1} ${y1} Z`} fill={c} />;
      })}
    </g>
  );
}

// Fyllning: randig rundad ruta
function FillIcon({ grey }) {
  const c = grey || '#c9cdd6';
  return (
    <g>
      <clipPath id="fillclip">
        <rect x="6" y="6" width="20" height="20" rx="5" />
      </clipPath>
      <g clipPath="url(#fillclip)">
        <rect x="6" y="6" width="20" height="20" fill="none" />
        {[-8, -3, 2, 7, 12, 17, 22].map((o) => (
          <line key={o} x1={o} y1="30" x2={o + 24} y2="6" stroke={c} strokeWidth="2.4" />
        ))}
      </g>
      <rect x="6" y="6" width="20" height="20" rx="5" fill="none" stroke={c} strokeWidth="1.5" />
    </g>
  );
}

// Rött diagonalt kryss/slash över låst ikon
function Slash() {
  return <line x1="6" y1="26" x2="26" y2="6" stroke="#C0392B" strokeWidth="2.6" strokeLinecap="round" />;
}
