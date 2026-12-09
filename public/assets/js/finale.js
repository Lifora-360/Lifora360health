/* Lifora home, chapter 4: four bright stars (your doctor, health coach, support team and care manager)
   link to one star, you. Then a field of stars for the first step, and finally three bright stars,
   left, middle and right, that lead to the other pages. Flying close to one shows a haze of its page.
   Drawn on a 2D canvas with real links laid over it. Original work. */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const range = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const ease = (x) => x * x * (3 - 2 * x);

export const FIN = { start: 17.05, people: 17.6, peopleOut: [19.55, 20.0], field: [19.8, 21.5], portals: 21.45, visit: 22.0, end: 25.2 };

// a real constellation, not a diagram: four named stars, a few small unnamed ones, and you a little off centre.
// each person reaches you along their own crooked path; two short tails give it the shape of a sky figure
const PEOPLE = [
  { name: "Your doctor", tag: "left", x: -0.98, y: -0.5, path: [[-0.46, -0.22]] },
  { name: "Your health coach", tag: "left", x: 0.58, y: -0.96, path: [[0.4, -0.38]] },
  { name: "Support team", tag: "above", x: 1.12, y: 0.3, path: [[0.62, 0.42]] },
  { name: "Your care manager", tag: "below", x: -0.5, y: 0.98, path: [[-0.18, 0.58]] }
];
const YOU = { x: 0.06, y: 0.1 };
const TAILS = [[[-0.98, -0.5], [-0.8, -1.0], [-0.55, -1.25]], [[1.12, 0.3], [1.38, 0.72]], [[0.58, -0.96], [0.98, -1.12]]];
const PAGES = [
  { href: "how-it-works.html", name: "Journey", glimpse: "The <em>journey.</em>", tint: "240,248,255", x: 0.2 },
  { href: "about.html", name: "About us", glimpse: "How Lifora <em>began.</em>", tint: "255,248,231", x: 0.5 },
  { href: "contact.html", name: "Contact", glimpse: "Let's <em>begin.</em>", tint: "240,255,240", x: 0.8 }
];

export function createFinale(stage, small) {
  const cv = document.createElement("canvas");
  cv.className = "sky"; cv.setAttribute("aria-hidden", "true");
  stage.insertBefore(cv, stage.querySelector(".mark"));
  const g = cv.getContext("2d");
  let W = 1, H = 1, dpr = 1;
  let s0 = 19; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;

  const field = Array.from({ length: small ? 260 : 520 }, () => ({ x: rnd() * 2 - 1, y: rnd() * 2 - 1, z: rnd(), s: 0.4 + rnd() * rnd() * 1.8, tw: rnd() * 6.28, sp: 0.5 + rnd() * 2, hue: rnd() }));

  // words that sit beside the stars
  const layer = document.createElement("div"); layer.className = "fin-layer"; stage.appendChild(layer);
  const tags = PEOPLE.concat([{ name: "You", you: true }]).map((p) => { const el = document.createElement("span"); el.className = "fin-tag" + (p.you ? " you" : ""); el.textContent = p.name; layer.appendChild(el); return el; });
  const portals = PAGES.map((p) => {
    const a = document.createElement("a"); a.className = "fin-portal"; a.href = p.href; a.tabIndex = -1;
    a.innerHTML = `<span class="haze" style="--tint:${p.tint}"><span class="glimpse">${p.glimpse}</span></span><span class="fin-name">${p.name}</span>`;
    layer.appendChild(a); return a;
  });

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }
  resize(); window.addEventListener("resize", resize);

  // a star like the ones in the sky around it: a bright point with only a faint glow, no rays
  function star(x, y, r, a, warm) {
    if (a <= 0) return;
    const R = Math.min(r, 2.6) * 0.85;
    g.globalAlpha = a * 0.5;
    const h = g.createRadialGradient(x, y, 0, x, y, R * 4);
    h.addColorStop(0, warm ? "rgba(255,230,185,0.55)" : "rgba(225,232,255,0.5)"); h.addColorStop(1, "rgba(225,232,255,0)");
    g.fillStyle = h; g.beginPath(); g.arc(x, y, R * 4, 0, 6.283); g.fill();
    g.globalAlpha = a; g.fillStyle = warm ? "#FFF4DE" : "#fff"; g.beginPath(); g.arc(x, y, R, 0, 6.283); g.fill();
  }

  let shown = false;
  function draw(u, t) {
    const on = u > FIN.start - 0.05;
    layer.style.visibility = on ? "visible" : "hidden";
    if (!on) { if (shown) { g.clearRect(0, 0, cv.width, cv.height); shown = false; } return; }
    shown = true;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;

    /* -- the field: always drifting towards you, thick for the first step -- */
    const enter = ease(range(u, FIN.start, FIN.start + 0.5));
    const dense = ease(range(u, FIN.field[0], FIN.field[0] + 0.5));
    const R = Math.max(W, H) * 0.6;
    const travel = (u - FIN.start) * 0.22 + range(u, FIN.peopleOut[0], FIN.peopleOut[1]) * 0.5 + range(u, FIN.field[1] - 0.2, FIN.portals + 0.3) * 0.5;
    for (const st of field) {
      const z = 1 - ((st.z + travel) % 1);          // 1 far, 0 at your eye
      const k = 0.35 / (z + 0.08);
      const x = cx + st.x * R * k, y = cy + st.y * R * k;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      const base = st.hue < 0.4 ? 1 : dense;        // most stars only come out for the first step
      const a = enter * base * clamp((1 - z) * 2.2, 0, 1) * (0.55 + 0.45 * Math.sin(t * st.sp + st.tw));
      if (a <= 0.01) continue;
      g.globalAlpha = a; g.fillStyle = st.hue > 0.85 ? "#FFE6C4" : "#EEF2FF";
      g.beginPath(); g.arc(x, y, st.s * (0.6 + 0.9 * (1 - z)), 0, 6.283); g.fill();
    }

    /* -- your people -- */
    const out = ease(range(u, FIN.peopleOut[0], FIN.peopleOut[1]));
    const pc = { x: small ? W * 0.5 : W * 0.64, y: small ? H * 0.6 : H * 0.52 };
    const pr = Math.min(small ? W * 0.27 : W * 0.2, H * 0.27);
    const zoomP = 1 + out * 3;
    const P = (p) => ({ x: pc.x + p.x * pr * zoomP, y: pc.y + p.y * pr * zoomP });
    const you = range(u, FIN.people, FIN.people + 0.3) * (1 - out);
    tags.forEach((el) => (el.style.opacity = 0));
    if (you > 0) {
      const Y = P(YOU);
      const lineStyle = () => { g.strokeStyle = "#E9DCC0"; g.lineWidth = 1; g.shadowColor = "rgba(255,220,160,0.8)"; g.shadowBlur = 7; };
      // draw a polyline up to fraction l of its length
      const partial = (pts, l) => {
        const seg = []; let tot = 0;
        for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y); seg.push(d); tot += d; }
        let left = tot * l; g.beginPath(); g.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length && left > 0; k++) {
          const f = Math.min(1, left / seg[k - 1]); left -= seg[k - 1];
          g.lineTo(pts[k - 1].x + (pts[k].x - pts[k - 1].x) * f, pts[k - 1].y + (pts[k].y - pts[k - 1].y) * f);
        }
        g.stroke();
        return { seg, tot };
      };
      const paths = PEOPLE.map((p) => [P(p), ...p.path.map(([x, y]) => P({ x, y })), Y]);
      PEOPLE.forEach((p, i) => {
        const s = FIN.people + 0.25 + i * 0.25, a = range(u, s, s + 0.3) * (1 - out);
        const l = ease(range(u, s + 0.2, s + 0.75));
        const pts = paths[i];
        if (l > 0) { g.globalAlpha = a * 0.55; lineStyle(); partial(pts, l); g.shadowBlur = 0; }
        // the small stars along the way light as the line reaches them
        for (let k = 1; k < pts.length - 1; k++) star(pts[k].x, pts[k].y, 1.7 + Math.sin(t * 1.7 + i + k) * 0.2, a * range(l, 0.25, 0.5), false);
        const q = pts[0];
        star(q.x, q.y, 2.8 + Math.sin(t * 1.4 + i) * 0.3, a, false);
        tags[i].style.opacity = a.toFixed(3);
        // the name sits on the side away from its lines, and never runs off the screen
        const el = tags[i], tw = el.offsetWidth, th = el.offsetHeight, side = small && p.tag === "left" ? "above" : p.tag;
        let lx = side === "left" ? q.x - 14 - tw : side === "right" ? q.x + 14 : q.x - tw / 2;
        const ly = side === "above" ? q.y - 12 - th : side === "below" ? q.y + 12 : q.y - th / 2;
        lx = clamp(lx, 10, W - 10 - tw);
        el.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px)`;
      });
      const linked = ease(range(u, FIN.people + 1.4, FIN.people + 1.8));
      // once all are linked: the tails fill in, and soft pulses travel each path to you and back
      if (linked > 0) {
        TAILS.forEach((tl, i) => {
          const pts = tl.map(([x, y]) => P({ x, y }));
          g.globalAlpha = 0.4 * linked * (1 - out); lineStyle(); partial(pts, linked); g.shadowBlur = 0;
          for (let k = 1; k < pts.length; k++) star(pts[k].x, pts[k].y, 1.5 + k * 0.2, linked * (1 - out) * range(linked, 0.3 * k, 0.3 * k + 0.4), false);
        });
        paths.forEach((pts, i) => {
          const seg = []; let tot = 0;
          for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y); seg.push(d); tot += d; }
          for (const dir of [1, -1]) {
            const k = ((t * 0.24 + i * 0.27 + (dir < 0 ? 0.5 : 0)) % 1), f = dir > 0 ? k : 1 - k;
            let left = tot * f, j = 0; while (j < seg.length - 1 && left > seg[j]) { left -= seg[j]; j++; }
            const ff = Math.min(1, left / seg[j]), x = pts[j].x + (pts[j + 1].x - pts[j].x) * ff, y = pts[j].y + (pts[j + 1].y - pts[j].y) * ff;
            const a = Math.sin(Math.PI * k) * linked * (1 - out) * (dir > 0 ? 0.9 : 0.5);
            g.globalAlpha = a; g.fillStyle = "#FFF1D6"; g.shadowColor = "rgba(255,220,160,1)"; g.shadowBlur = 10;
            g.beginPath(); g.arc(x, y, dir > 0 ? 1.8 : 1.3, 0, 6.283); g.fill(); g.shadowBlur = 0;
          }
        });
        g.globalAlpha = 1;
      }
      star(Y.x, Y.y, 3.4 + linked * 1.2 + Math.sin(t * 1.1) * 0.3, you, true);
      tags[4].style.opacity = (you * (0.6 + 0.4 * linked)).toFixed(3);
      tags[4].style.transform = `translate(${Y.x.toFixed(1)}px, ${(Y.y + 16).toFixed(1)}px) translateX(-50%)`;
    }

    /* -- three bright stars, and a close look at each in turn -- */
    const pa = ease(range(u, FIN.portals, FIN.portals + 0.45));
    // which star the view drifts to: 0 none, then 1, 2, 3, then back out to all three
    const seg = (u - FIN.visit) / 0.8;
    let fx = cx, fy = cy, zoom = 1, focus = -1;
    if (u > FIN.visit && seg < 3.5) {
      const i = Math.min(2, Math.floor(seg)), f = seg - i;
      const inK = ease(clamp(f / 0.35, 0, 1)), outK = i === 2 || seg >= 3 ? ease(clamp((seg - 3) / 0.5, 0, 1)) : 0;
      const prev = i > 0 ? PAGES[i - 1].x : 0.5, from = i === 0 ? 0.5 : prev;
      const px = from + (PAGES[i].x - from) * inK;
      const k = (i === 0 ? inK : 1) * (1 - outK);
      fx = W * (0.5 + (px - 0.5) * (1 - outK)); zoom = 1 + k * 0.9; focus = f > 0.2 && outK < 0.5 ? i : -1;
    }
    const sy = small ? H * 0.55 : H * 0.55;
    portals.forEach((el, i) => {
      const p = PAGES[i];
      const x = cx + (W * p.x - fx) * zoom, y = cy + (sy - cy) * zoom;
      const a = pa * clamp((range(u, FIN.portals + i * 0.12, FIN.portals + i * 0.12 + 0.35)), 0, 1);
      star(x, y, (small ? 3.2 : 4) * (1 + (focus === i ? 0.3 : 0)) + Math.sin(t * 1.3 + i * 2) * 0.35, a, i === 1);
      el.style.opacity = a.toFixed(3);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.classList.toggle("near", focus === i);
      el.tabIndex = a > 0.5 ? 0 : -1;
      el.style.pointerEvents = a > 0.5 ? "auto" : "none";
    });
    g.globalAlpha = 1;
  }
  return { draw };
}
