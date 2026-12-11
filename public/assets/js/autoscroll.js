/* Auto scroll for the Home journey.
   On from the start (unless the visitor asked their system for less motion, or switched it off earlier in this visit).
   It glides from one moment to the next and rests wherever there are words, long enough to read them.
   Any wheel, touch or key from the visitor pauses it; it picks up again from wherever they are after a few quiet seconds. */

const SPEED = 0.55;          // screen heights per second while gliding
const READ_WPS = 3.2;        // words read per second (a calm ~190 words a minute)
const IDLE_MS = 4000;        // quiet time after the visitor's own scrolling before auto scroll carries on
const KEY = "lifora-auto";

const easeInOut = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
const wordCount = (el) => (el.textContent || "").trim().split(/\s+/).filter(Boolean).length;
const readTime = (words) => Math.max(2, 1 + words / READ_WPS);

// where to rest, in screen heights, and for how long (seconds)
function buildStops(stage, END, extra) {
  const stops = extra.slice();
  stage.querySelectorAll(".beat").forEach((el) => {
    const at = el.getAttribute("data-in").split(",").map(Number);
    let read = at[1];
    el.querySelectorAll(".part").forEach((p) => { read = Math.max(read, Number(p.getAttribute("data-in").split(",")[1])); });
    if (at[2] < 99) read = Math.min(read + 0.05, at[2] - 0.03);
    if (el.classList.contains("corner")) return; // "Where we help" is read together with the first leaf
    stops.push({ u: read, hold: readTime(wordCount(el)) });
  });
  stops.push({ u: END, hold: 0 });
  stops.sort((a, b) => a.u - b.u);
  // two rests very close together become one longer rest
  const merged = [];
  for (const s of stops) {
    const p = merged[merged.length - 1];
    if (p && s.u - p.u < 0.12) { p.u = Math.max(p.u, s.u); p.hold = Math.max(p.hold, s.hold) + 0.5; } else merged.push({ ...s });
  }
  return merged;
}

export function createAutoScroll({ space, stage, END, extraStops, button }) {
  if (!button) return { start() {} };
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saved = sessionStorage.getItem(KEY);
  let on = saved ? saved === "1" : !reduce;
  const stops = buildStops(stage, END, extraStops);

  let seg = null, holdUntil = 0, idleUntil = 0, started = false, running = false;
  const vh = () => window.innerHeight;
  const top = () => space.getBoundingClientRect().top + window.scrollY;
  const pos = () => Math.min(END, Math.max(0, (window.scrollY - top()) / vh()));
  const go = (u) => window.scrollTo({ top: top() + u * vh(), left: 0, behavior: "instant" });

  function show() {
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.setAttribute("aria-label", on ? "Auto scroll is on. Turn it off" : "Auto scroll is off. Turn it on");
  }
  button.addEventListener("click", () => {
    on = !on; sessionStorage.setItem(KEY, on ? "1" : "0"); show();
    seg = null; idleUntil = 0; holdUntil = performance.now() + 600;
    if (on) run();
  });
  show();

  // the visitor's own scrolling always wins
  const pause = () => { if (!on) return; seg = null; idleUntil = performance.now() + IDLE_MS; };
  window.addEventListener("wheel", pause, { passive: true });
  window.addEventListener("touchstart", pause, { passive: true });
  window.addEventListener("touchmove", pause, { passive: true });
  const KEYS = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "];
  window.addEventListener("keydown", (e) => { if (KEYS.includes(e.key)) pause(); });
  window.addEventListener("pointerdown", (e) => { if (e.target === document.documentElement || e.clientX > document.documentElement.clientWidth) pause(); });

  function tick(now) {
    if (!on || !started) { running = false; return; }
    requestAnimationFrame(tick);
    if (document.hidden) { seg = null; return; }
    if (now < idleUntil) return;
    if (seg) {
      const k = (now - seg.t0) / seg.dur;
      go(seg.from + (seg.to - seg.from) * easeInOut(k));
      if (k >= 1) { holdUntil = now + seg.hold * 1000; seg = null; }
      return;
    }
    if (now < holdUntil) return;
    const u = pos(), next = stops.find((s) => s.u > u + 0.02);
    if (!next) return; // the end of the journey: rest here
    const dist = next.u - u;
    seg = { from: u, to: next.u, t0: now, dur: Math.max(900, (dist / SPEED) * 1000 * 1.25), hold: next.hold };
  }
  function run() { if (!running && started) { running = true; requestAnimationFrame(tick); } }

  return {
    // called once the opening has settled
    start(delay) {
      button.hidden = false;
      started = true; holdUntil = performance.now() + (delay || 0);
      if (on) run();
    },
  };
}
