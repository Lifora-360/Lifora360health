/* Lifora opening intro: petals and leaves drift up out of the garden and settle into the emblem.
   A copy of the emblem then drops down and opens into the name, and the tagline appears.
   Original work. Skipped for reduced motion. */
export function playIntro(mark, opts = {}) {
  if (!mark || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const img = mark.querySelector("img"), h1 = mark.querySelector("h1"), tag = mark.querySelector("p");
  if (!img || !h1) return;
  mark.classList.add("intro");

  const go = () => {
    const box = img.getBoundingClientRect(), stage = mark.parentElement.getBoundingClientRect();
    if (!box.width) { finish(); return; }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cv = document.createElement("canvas");
    cv.className = "intro-canvas"; cv.setAttribute("aria-hidden", "true");
    cv.width = stage.width * dpr; cv.height = stage.height * dpr;
    mark.parentElement.appendChild(cv);
    const g = cv.getContext("2d"); g.scale(dpr, dpr);

    // where the emblem's ink is, sampled on a fine grid
    const S = 3, w = Math.round(box.width), h = Math.round(box.height);
    const off = document.createElement("canvas"); off.width = w; off.height = h;
    const og = off.getContext("2d"); og.drawImage(img, 0, 0, w, h);
    let data;
    try { data = og.getImageData(0, 0, w, h).data; } catch (e) { cv.remove(); finish(); return; }
    const ox = box.left - stage.left, oy = box.top - stage.top;
    const flowers = ["#F2667E", "#FF8A4C", "#9B6CF2", "#FFC53D", "#F7E6D4", "#E0397D"], greens = ["#2E5A2A", "#3E7034", "#24461F"];
    const parts = [];
    for (let y = 0; y < h; y += S) for (let x = 0; x < w; x += S) {
      const k = (y * w + x) * 4;
      if (data[k + 3] < 140) continue;
      const leaf = Math.random() < 0.35;
      // start low in the garden, spread across the screen
      const sx = Math.random() * stage.width, sy = stage.height * (0.65 + Math.random() * 0.5);
      parts.push({
        tx: ox + x, ty: oy + y, sx, sy, cx: sx + (Math.random() - 0.5) * stage.width * 0.4, cy: oy - 60 - Math.random() * 160,
        delay: Math.random() * 0.9 + (1 - y / h) * 0.25, spin: (Math.random() - 0.5) * 8, rot: Math.random() * 6.28,
        size: leaf ? 3.2 + Math.random() * 2 : 2.4 + Math.random() * 1.8, leaf,
        from: leaf ? greens[(Math.random() * 3) | 0] : flowers[(Math.random() * flowers.length) | 0],
        to: `rgb(${data[k]},${data[k + 1]},${data[k + 2]})`
      });
    }
    const T = 2.6, t0 = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    function petal(p, x, y, s, r, col, a) {
      g.save(); g.translate(x, y); g.rotate(r); g.globalAlpha = a; g.fillStyle = col;
      g.beginPath();
      if (p.leaf) { g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.7, s, 0); g.quadraticCurveTo(0, s * 0.7, -s, 0); }
      else g.ellipse(0, 0, s, s * 0.6, 0, 0, Math.PI * 2);
      g.fill(); g.restore();
    }
    function frame(now) {
      const t = (now - t0) / 1000;
      g.clearRect(0, 0, stage.width, stage.height);
      let done = true;
      for (const p of parts) {
        const u = Math.min(1, Math.max(0, (t - p.delay) / (T - 1)));
        if (u < 1) done = false;
        const e = ease(u), a1 = 1 - e;
        // a curved flight: rise out of the garden, then settle into place
        const x = a1 * a1 * p.sx + 2 * a1 * e * p.cx + e * e * p.tx;
        const y = a1 * a1 * p.sy + 2 * a1 * e * p.cy + e * e * p.ty;
        const s = p.size * (1 - e * 0.45);
        petal(p, x, y, s, p.rot + p.spin * (1 - e), e > 0.7 ? p.to : p.from, Math.min(1, u * 4) * (0.85 + 0.15 * e));
      }
      if (!done) requestAnimationFrame(frame);
      else settle();
    }
    function settle() {
      mark.classList.add("emblem-in");
      cv.style.transition = "opacity .6s ease"; cv.style.opacity = "0";
      setTimeout(() => cv.remove(), 700);
      // on the space home page the name and tagline arrive with scrolling instead
      if (opts.logoOnly) { setTimeout(finish, 700); return; }
      // a copy of the emblem drops down and opens into the name
      const copy = img.cloneNode(); copy.className = "intro-drop"; copy.alt = "";
      const hb = h1.getBoundingClientRect(), mb = mark.getBoundingClientRect();
      copy.style.left = (box.left - mb.left) + "px"; copy.style.top = (box.top - mb.top) + "px"; copy.style.width = box.width + "px";
      mark.appendChild(copy);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const dy = hb.top + hb.height / 2 - (box.top + box.height / 2);
        copy.style.transform = `translateY(${dy}px) scale(0.32)`; copy.style.opacity = "0";
      }));
      setTimeout(() => { mark.classList.add("name-in"); }, 520);
      setTimeout(() => { copy.remove(); mark.classList.add("tag-in"); }, 1500);
      setTimeout(finish, 2600);
    }
    requestAnimationFrame(frame);
  };

  function finish() { mark.classList.remove("intro", "emblem-in", "name-in", "tag-in"); }
  if (img.complete && img.naturalWidth) setTimeout(go, 350); else img.addEventListener("load", () => setTimeout(go, 350), { once: true });
}
