// Ringla – geometrimatte (spec §2, §9)

export const mod360 = (a) => ((a % 360) + 360) % 360;

// Punkt på cirkel i SVG-koordinater (y nedåt → medurs-positiva vinklar).
export function polar(r, deg) {
  const rad = (deg * Math.PI) / 180;
  return [r * Math.cos(rad), r * Math.sin(rad)];
}

// Annulär sektor som SVG-path. Vinklar i grader, lokala (ringrotation läggs på via transform).
export function segPath(rInner, rOuter, a0, a1) {
  const [x0o, y0o] = polar(rOuter, a0);
  const [x1o, y1o] = polar(rOuter, a1);
  const [x1i, y1i] = polar(rInner, a1);
  const [x0i, y0i] = polar(rInner, a0);
  const large = a1 - a0 > 180 ? 1 : 0;
  return [
    `M ${x0o} ${y0o}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${x1o} ${y1o}`,
    `L ${x1i} ${y1i}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${x0i} ${y0i}`,
    'Z',
  ].join(' ');
}

// Vilket segmentindex ligger under skärmvinkeln θ, givet ringens rotation.
export function idxUnder(theta, ringRotation, segments) {
  const seg = 360 / segments;
  return Math.floor(mod360(theta - ringRotation) / seg) % segments;
}

// Mittvinkeln (lokal) för segment i.
export function segCenter(i, segments) {
  const seg = 360 / segments;
  return (i + 0.5) * seg;
}

// Skärmvinkel för en pekpunkt i viewBox-koordinater.
export function angleOf(x, y) {
  return mod360((Math.atan2(y, x) * 180) / Math.PI);
}

// Konvertera klient-pixel (event) → viewBox-koordinater för ett SVG-element.
// viewBox är kvadratisk och centrerad (-H..H), storlek = 2*half.
export function clientToView(evt, svgEl, half = 240) {
  const rect = svgEl.getBoundingClientRect();
  const px = (evt.clientX - rect.left) / rect.width; // 0..1
  const py = (evt.clientY - rect.top) / rect.height;
  return [px * 2 * half - half, py * 2 * half - half];
}

export const radiusOf = (x, y) => Math.hypot(x, y);

// Kl-12-riktningen i SVG (uppåt) = -90° → normaliserat 270°.
export const TOP_ANGLE = 270;
