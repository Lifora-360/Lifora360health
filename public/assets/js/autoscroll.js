/* Auto scroll for the Home journey.
   On from the start (unless the visitor's system asks for less motion, or they switched it off earlier in this visit).
   It is one unbroken glide, like a camera on a track, from the first word to the last, at one steady pace. It never stops or slows.
   Any wheel, touch or key from the visitor pauses it; it carries on from wherever they are after a few quiet seconds. */

const VMAX = 0.32;           // screen heights per second on open ground (the whole journey takes about 1 min 20 s)
const RAMP = 1.6;            // seconds to ease up to full pace when it starts
const IDLE_MS = 4000;        // quiet time after the visitor's own scrolling before auto scroll carries on
const KEY = "lifora-auto";

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (x) => x * x * (3 - 2 * x);

export function createAutoScroll({ space, stage, END, button }) {
  if (!button) return { start() {} };
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saved = sessionStorage.getItem(KEY);
  let on = saved ? saved === "1" : !reduce;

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
    const dt = clamp((now - last) / 1000, 0, 0.25); last = now;
    if (document.hidden) { since = 0; return; }
    // the visitor is in charge: follow them, and carry on from where they stopped, easing back in
    if (now < idleUntil) { u = pos(); since = 0; return; }
    if (u >= END) return; // the end of the journey
    since += dt;
    const ramp = smooth(clamp(since / RAMP, 0, 1));
    u = Math.min(END, u + VMAX * ramp * dt);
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
