/* Auto scroll for the Home journey.
   On from the start (unless the visitor's system asks for less motion, or they switched it off earlier in this visit).
   It moves like a camera on a slow track: it eases up to speed, glides, eases down into each stopping point, rests on the words
   for as long as they take to read, then carries on. It never jumps between frames.
   Any wheel, touch or key from the visitor pauses it; it picks up from wherever they are after a few quiet seconds. */

const VMAX = 0.42;           // screen heights per second at full glide
const ACC = 0.38;            // how quickly it speeds up or slows down (screen heights per second, each second)
const VMIN = 0.035;          // never stall short of a stop
const READ_WPS = 3.2;        // words read per second (a calm ~190 words a minute)
const IDLE_MS = 4000;        // quiet time after the visitor's own scrolling before auto scroll carries on
const KEY = "lifora-auto";

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const wordCount = (el) => (el.textContent || "").trim().split(/\s+/).filter(Boolean).length;
const readTime = (words) => Math.max(2, 1 + words / READ_WPS);

// where to rest, in screen heights, and for how long (seconds)
function buildStops(stage, END, extra) {
  const stops = extra.slice();
  stage.querySelectorAll(".beat").forEach((el) => {
    if (el.classList.contains("corner")) return; // "Where we help" is read together with the first leaf
    // rest on the words when they are fully there: the middle of the time they stay on screen
    // (the appear and disappear fades are skipped), and after any parts that arrive later
    const at = el.getAttribute("data-in").split(",").map(Number);
    let from = at[1];
    el.querySelectorAll(".part").forEach((p) => { from = Math.max(from, Number(p.getAttribute("data-in").split(",")[1])); });
    const read = at[2] < 99 ? (from + at[2]) / 2 : from + 0.4;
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

  // the motion: x is where we are (screen heights from the top of the journey), v its speed
  let x = 0, v = 0, phase = "hold", target = null, holdUntil = 0, idleUntil = 0, started = false, running = false, last = 0;
  const vh = () => window.innerHeight;
  const top = () => space.getBoundingClientRect().top + window.scrollY;
  const pos = () => clamp((window.scrollY - top()) / vh(), 0, END);
  const go = (u) => window.scrollTo({ top: top() + u * vh(), left: 0, behavior: "instant" });

  function show() {
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.setAttribute("aria-label", on ? "Auto scroll is on. Turn it off" : "Auto scroll is off. Turn it on");
  }
  button.addEventListener("click", () => {
    on = !on; sessionStorage.setItem(KEY, on ? "1" : "0"); show();
    v = 0; phase = "hold"; holdUntil = performance.now() + 600; idleUntil = 0;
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
    if (document.hidden) { v = 0; phase = "hold"; holdUntil = now + 500; return; }
    // the visitor is in charge: follow them, and carry on from where they stopped
    if (now < idleUntil) { x = pos(); v = 0; phase = "hold"; holdUntil = idleUntil; return; }

    if (phase === "hold") {
      v = 0;
      if (now < holdUntil) return;
      x = pos();
      target = stops.find((s) => s.u > x + 0.02);
      if (!target) return; // the end of the journey: rest here
      phase = "move";
    }

    // moving: speed up from rest, cruise, then brake so that we arrive gently on the stop
    const rem = target.u - x;
    if (rem <= 0.0015) {
      x = target.u; v = 0; phase = "hold"; go(x);
      holdUntil = now + target.hold * 1000;
      return;
    }
    const brake = (v * v) / (2 * ACC);
    v = rem <= brake + 0.02 ? Math.max(VMIN, v - ACC * dt) : Math.min(VMAX, v + ACC * dt);
    x = Math.min(target.u, x + v * dt);
    go(x);
  }
  function run() { if (!running && started) { running = true; last = performance.now(); requestAnimationFrame(tick); } }

  return {
    // called once the opening has settled
    start(delay) {
      button.hidden = false;
      started = true; holdUntil = performance.now() + (delay || 0);
      if (on) run();
    },
  };
}
