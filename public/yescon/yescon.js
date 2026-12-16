// YESCON stall page behaviour (kept out of the HTML: the site CSP blocks inline scripts).
  // The two forms. Paste each Google Form's own link (docs.google.com/forms/...) here:
  // a Google Form opens inside this page; any other link opens normally.
  // While LIFORA_FORM is empty the Lifora button opens WhatsApp with a YESCON message.
  const LIFORA_FORM = "https://docs.google.com/forms/d/e/1FAIpQLSfCGdVsRfFxp-phTwJWxYhMK1mDiusPUF8aqcxGUbRFKU5G2Q/viewform";
  const RR_FORM = "https://docs.google.com/forms/d/e/1FAIpQLSeOhc9z3BUQmDol0dd13i62k_5AwuGSl3pt_eqQNinheF9uNQ/viewform";
  const WA = "https://wa.me/919788773639?text=" + encodeURIComponent("Hi Lifora, I met you at YESCON");

  const sheet = document.getElementById("sheet"), frame = document.getElementById("form");
  const embeddable = u => /^https:\/\/docs\.google\.com\/forms\//.test(u);
  const embedUrl = u => { const x = new URL(u); x.searchParams.set("embedded", "true"); return x.href; };
  let opener = null;

  function openSheet(title, url, showWa, from) {
    opener = from;
    document.getElementById("sheet-title").textContent = title;
    document.getElementById("alt").hidden = !showWa;
    if (frame.dataset.src !== url) { frame.src = embedUrl(url); frame.dataset.src = url; }
    sheet.classList.add("open");
    history.pushState({ sheet: 1 }, "");
    document.getElementById("back").focus();
  }
  function closeSheet() { sheet.classList.remove("open"); resetCues(); if (opener) opener.focus(); }

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  function slide(cue, done) {
    // Move the arrow from the left end of the bar to the right end, then carry on.
    if (still.matches) return done();
    const i = cue.querySelector("i"), dx = cue.clientWidth - i.offsetWidth - 20;
    cue.classList.add("going");
    i.style.transform = `translate(${dx}px,-50%)`;
    setTimeout(done, 480);
  }
  // After the arrow: fade the page, part the curtain to show the chosen brand, then go.
  const BRAND = { lifora: ["#063F3C", "/assets/img/emblem-dark.png"], rr: ["#59132B", "/yescon/rr-logo.png"] };
  function part(id, title, go) {
    if (still.matches || !window.drapeOpen) return go();
    const [colour, logo] = BRAND[id];
    document.body.style.setProperty("--reveal", colour);
    document.getElementById("reveal-logo").src = logo;
    document.getElementById("reveal-name").textContent = title;
    document.body.classList.add("parting");
    setTimeout(() => window.drapeOpen(go), 250);
  }
  function unpart() { if (document.body.classList.contains("parting")) { document.body.classList.remove("parting"); window.drapeReset && window.drapeReset(); } }
  function resetCues() { unpart(); document.querySelectorAll(".cue").forEach(c => { c.classList.remove("going"); c.querySelector("i").style.transform = ""; }); }
  window.addEventListener("pageshow", resetCues);

  function wire(id, title, form, fallback, showWa) {
    const a = document.getElementById(id), url = form || fallback, cue = a.parentElement.querySelector(".cue");
    a.href = url;
    a.addEventListener("click", e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      slide(cue, () => part(id, title, () => embeddable(url) ? openSheet(title, url, showWa, a) : (location.href = url)));
    });
  }
  wire("lifora", "Lifora", LIFORA_FORM, WA, true);
  wire("rr", "RR Lifeora", RR_FORM, "", false);
  document.getElementById("alt-wa").href = WA;

  document.getElementById("back").addEventListener("click", () => history.back());
  window.addEventListener("popstate", () => { if (sheet.classList.contains("open")) closeSheet(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && sheet.classList.contains("open")) history.back(); });
