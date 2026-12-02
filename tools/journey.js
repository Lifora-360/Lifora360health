// Stand-in journey illustration (from Prakash's first drawing). Replace public/assets/img/journey.svg with the final Figma export.

const fs = require("fs");

const W = 2400, H = 960, B = 470; // B = path baseline
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const r = (a, b) => a + (b - a) * rnd();

const TEAL = "#063F3C", GOLD = "#E3A944", MUTED = "#5D6B68";
const greens = ["#1F7A5C", "#2E9469", "#4FAE7C", "#7DC69A", "#0B5550"];
const parts = [];

// ---- A. Tangled roots of everyday life, gathering into the first step
const P = { x: 700, y: B };
const labels = ["Food", "Weight", "Energy", "Gut", "Sleep", "Sugar", "BP", "PCOS", "Mood"];
labels.forEach((t, i) => {
  const y = 95 + i * (720 / (labels.length - 1));
  parts.push(`<text x="40" y="${y + 15}" font-family="Jost" font-size="44" font-weight="500" fill="${TEAL}">${t}</text>`);
});
for (let k = 0; k < 34; k++) {
  const sy = 95 + r(-20, 740);
  const sx = r(225, 270);
  // wobbly curve toward P via 3 control points
  const c1 = { x: sx + r(80, 180), y: sy + r(-60, 60) };
  const c2 = { x: sx + r(220, 360), y: (sy + P.y) / 2 + r(-120, 120) };
  const c3 = { x: P.x - r(60, 140), y: P.y + r(-50, 50) };
  const w = r(1.6, 4.2);
  parts.push(`<path d="M${sx},${sy} C${c1.x},${c1.y} ${c2.x - 60},${c2.y} ${c2.x},${c2.y} S${c3.x},${c3.y} ${P.x},${P.y}" fill="none" stroke="${greens[k % greens.length]}" stroke-width="${w}" stroke-linecap="round" opacity="${r(0.55, 0.95)}"/>`);
}

// ---- B. The path: winds through full circles (the knots of problems), someone walking along it
const loops = [{ x: 930, r: 70 }, { x: 1240, r: 112 }, { x: 1520, r: 78 }];
const wave = (x) => B + 9 * Math.sin((x - P.x) / 55);
// knots inside circles
loops.forEach((L) => {
  const cy = B - L.r;
  parts.push(`<circle cx="${L.x}" cy="${cy}" r="${L.r - 6}" fill="#E8735A" opacity="0.14"/>`);
  for (let j = 0; j < 7; j++) {
    const rr = (L.r - 14) * r(0.35, 0.95);
    parts.push(`<ellipse cx="${L.x + r(-8, 8)}" cy="${cy + r(-8, 8)}" rx="${rr}" ry="${rr * r(0.8, 1)}" fill="none" stroke="#D2483A" stroke-width="${r(1.4, 2.6)}" opacity="${r(0.5, 0.85)}" transform="rotate(${r(0, 180)} ${L.x} ${cy})"/>`);
  }
});
// the path itself: wavy segments, each loop a full circle the path travels around
let d = `M${P.x},${P.y}`;
let x = P.x;
const seg = (toX) => { for (let xx = x + 10; xx <= toX; xx += 10) d += ` L${xx},${toX === xx ? B : wave(xx).toFixed(1)}`; x = toX; };
loops.forEach((L) => {
  seg(L.x);
  d += ` L${L.x},${B} A${L.r},${L.r} 0 1,0 ${L.x},${B - 2 * L.r} A${L.r},${L.r} 0 1,0 ${L.x},${B}`;
});
seg(1680);
parts.push(`<path d="${d}" fill="none" stroke="${GOLD}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
// first step dot
parts.push(`<circle cx="${P.x}" cy="${P.y}" r="17" fill="${GOLD}"/><circle cx="${P.x}" cy="${P.y}" r="28" fill="none" stroke="${GOLD}" stroke-width="2.5" opacity="0.6"/>`);
parts.push(`<text x="${P.x + 40}" y="${P.y + 100}" text-anchor="start" font-family="Jost" font-size="42" font-weight="600" fill="${TEAL}">First step</text>`);

// walker on the path between the first two circles
const wx = 1085, wy = wave(1085) - 4;
parts.push(`<g transform="translate(${wx},${wy})" fill="none" stroke="${TEAL}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="4" cy="-112" r="13" fill="${TEAL}" stroke="none"/>
  <path d="M0,-92 L-6,-46"/>
  <path d="M-6,-46 L-24,-22 L-30,0"/>
  <path d="M-6,-46 L12,-22 L24,-2"/>
  <path d="M-2,-84 L-22,-62 L-30,-44"/>
  <path d="M-2,-84 L18,-66 L32,-72"/>
</g>`);

// bud where the path turns into a stem
const bx = 1680;
parts.push(`<path d="M${bx},${B} C${bx - 18},${B - 30} ${bx - 10},${B - 62} ${bx},${B - 78} C${bx + 10},${B - 62} ${bx + 18},${B - 30} ${bx},${B}Z" fill="#D9779A"/>`);
parts.push(`<path d="M${bx},${B} C${bx - 30},${B - 18} ${bx - 40},${B - 34} ${bx - 44},${B - 46}" fill="none" stroke="#2E9469" stroke-width="4" stroke-linecap="round"/>`);

// ---- C. Stem grows and branches into clear outcomes
const S = { x: 1880, y: B };
for (let k = 0; k < 4; k++) {
  parts.push(`<path d="M${bx},${B} C${bx + 60},${B + r(-26, 26)} ${S.x - 80},${B + r(-26, 26)} ${S.x},${S.y}" fill="none" stroke="${greens[k]}" stroke-width="${r(3, 6)}" stroke-linecap="round"/>`);
}
const outcomes = ["Prevent", "Improve", "Optimise", "Keep track", "Best life"];
outcomes.forEach((t, i) => {
  const ey = 110 + i * 180, ex = 2080;
  for (let k = 0; k < 2; k++) {
    parts.push(`<path d="M${S.x},${S.y} C${S.x + 90},${S.y + r(-10, 10)} ${ex - 150},${ey + r(-12, 12)} ${ex},${ey}" fill="none" stroke="${greens[(i + k) % 4]}" stroke-width="${k ? 2.5 : 5}" stroke-linecap="round"/>`);
  }
  // small flower at the tip
  for (let p = 0; p < 5; p++) {
    const a = p * 72 * Math.PI / 180;
    parts.push(`<ellipse cx="${ex + 14 * Math.cos(a)}" cy="${ey + 14 * Math.sin(a)}" rx="10" ry="6" fill="${i === 4 ? GOLD : "#D9779A"}" transform="rotate(${p * 72} ${ex + 14 * Math.cos(a)} ${ey + 14 * Math.sin(a)})"/>`);
  }
  parts.push(`<circle cx="${ex}" cy="${ey}" r="6" fill="${TEAL}"/>`);
  parts.push(`<text x="${ex + 38}" y="${ey + 11}" font-family="Jost" font-size="46" font-weight="${i === 4 ? 700 : 500}" fill="${TEAL}">${t}</text>`);
});

// section captions
[["EVERYDAY LIFE", 330], ["THE JOURNEY", 1200], ["CLEAR OUTCOMES", 2150]].forEach(([t, cx]) =>
  parts.push(`<text x="${cx}" y="${H - 20}" text-anchor="middle" font-family="Jost" font-size="30" letter-spacing="5" font-weight="500" fill="${MUTED}">${t}</text>`));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The Lifora journey: tangled everyday problems gather into a first step, a path walks through three knots, and grows into five flowers: Prevent, Improve, Optimise, Keep track, Best life." viewBox="0 0 ${W} ${H}">${parts.join("\n")}</svg>`;
fs.writeFileSync(__dirname + "/../public/assets/img/journey.svg", svg);
console.log("wrote public/assets/img/journey.svg");
