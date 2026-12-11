/* Auto scroll for the Home journey.
   On from the start (unless the visitor's system asks for less motion, or they switched it off earlier in this visit).
   It is one unbroken glide, like a camera on a track, from the first word to the last. It never stops: it only
   eases down to a slower pace while the words of a moment are on screen, so they can be read, then picks up again.
   Any wheel, touch or key from the visitor pauses it; it carries on from wherever they are after a few quiet seconds. */

const VMAX = 0.32;           // screen heights per second on open ground (the whole journey takes about 1 min 20 s)
const SLOW_MIN = 0.42;       // the slowest pace on a line of text, as a share of VMAX (never zero)
const EDGE = 0.22;           // how far, in screen heights, the slowdown eases in and out around each line
const RAMP = 1.6;            // seconds to ease up to full pace when it starts
const IDLE_MS = 4000;        // quiet time after the visitor's own scrolling before auto scroll carries on
const KEY = "lifora-auto";

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (x) => x * x * (3 - 2 * x);
const wordCount = (el) => (el.textContent || "").trim().split(/\s+/).filter(Boolean).length;

// the stretches of the journey where words are on screen, with how slowly to pass them
function buildZones(stage, END, extra) {
  const zones = extra.slice();
  stage.querySelectorAll(".beat").forEach((el) => {
    if (el.classList.contains("corner")) return; // "Where we help" is read together with the first leaf
    const at = el.getAttribute("data-in").split(",").map(Number);
    let from = at[1], to = at[2] < 99 ? at[2] : at[1] + 0.8;
    el.querySelectorAll(".part").forEach((p) => { from = Math.max(from, Number(p.getAttribute("data-in").split(",")[1])); });
    const words = wordCount(el);
    // more words, a slower pace: about 3 words a second at the slowest
    const pace = clamp(SLOW_MIN - words / 160, 0.22, SLOW_MIN);
    zones.push({ from, to, pace });
  });
  return zones.map((z) => ({ ...z, to: Math.min(z.to, END) })).sort((a, b) => a.from - b.from);
}

// pace multiplier at a point of the journey: 1 on open ground, down to the zone's pace on a line
function paceAt(zones, u) {
  let m = 1;
  for (const z of zones) {
    if (u < z.from - EDGE || u > z.to + EDGE) continue;
    const inside = u >= z.from && u <= z.to ? 1 : 0;
    const dIn = u < z.from ? (z.from - u) / EDGE : u > z.to ? (u - z.to) / EDGE : 0;
    const w = inside ? 1 : 1 - smooth(clamp(dIn, 0, 1));
    m = Math.min(m, 1 - (1 - z.pace) * w);
  }
  return Math.max(0.2, m);
}

export function createAutoScroll({ space, stage, END, extraStops, button }) {
  if (!button) return { start() {} };
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saved = sessionStorage.getItem(KEY);
  let on = saved ? saved === "1" : !reduce;
  const zones = buildZones(stage, END, extraStops);

  let u = 0, since = 0, idleUntil = 0, started = false, running = false, last = 0;
  const vh = () => window.innerHeight;
  const top = () => space.getBoundingClientRect().top + window.scrollY;
  const pos = () => clamp((window.scrollY - top()) / vh(), 0, END);
  const go = (x) => window.scrollTo({ top: top() + x * vh(), left: 0, behavior: "instant" });

  function show() {
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.setAttribute("aria-label", on ? "Auto scroll is on. Turn it off" : "Auto scroll is off. Turn it on");
  }
  button.addEventListener("click", () => {
    on = !on; sessionStorage.setItem(KEY, on ? "1" : "0"); show();
    since = 0; idleUntil = 0;
    if (on) run();
  });
  show();

  // the visitor's own scrolling always wins
  const pause = () => { if (!on) return; idleUntil = performance.now() + IDLE_MS; };
  window.addEventListener("wheel", pause, { passive: true });
  window.addEventListener("touchstart", pause, { passive: true });
  window.addEventListener("touchmove", pause, { passive: true });
  const KEYS = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "];
  window.addEventListener("keydown", (e) => { if (KEYS.includes(e.key)) pause(); });
  window.addEventListener("pointerdown", (e) => { if (e.clientX > document.documentElement.clientWidth) pause(); });

  function tick(now) {
    if (!on || !started) { running = false; return; }
    requestAnimationFrame(tick);
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
    if (document.hidden) { since = 0; return; }
    // the visitor is in charge: follow them, and carry on from where they stopped, easing back in
    if (now < idleUntil) { u = pos(); since = 0; return; }
    if (u >= END) return; // the end of the journey
    since += dt;
    const ramp = smooth(clamp(since / RAMP, 0, 1));
    u = Math.min(END, u + VMAX * ramp * paceAt(zones, u) * dt);
    go(u);
  }
  function run() { if (!running && started) { running = true; last = performance.now(); requestAnimationFrame(tick); } }

  return {
    // called once the opening has settled
    start(delay) {
      button.hidden = false;
      started = true;
      if (on) setTimeout(run, delay || 0);
    },
  };
}
