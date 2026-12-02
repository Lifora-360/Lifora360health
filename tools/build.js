// Builds public/*.html from src/pages/*.html + src/partials. Run: node tools/build.js
// Edit contact details in src/site.json; edit page text in src/pages.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const site = JSON.parse(fs.readFileSync(path.join(root, "src/site.json"), "utf8"));
const part = (n) => fs.readFileSync(path.join(root, "src/partials", n + ".html"), "utf8");
const T = "#063F3C", G = "#D9A13A", L = "#2E9469", P = "#D9779A";
const icons = {
  // small line illustrations for the logo menu
  mHome: `<svg viewBox="0 0 88 88" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M14 72h60" stroke="${T}" stroke-width="2"/><path d="M44 72V40" stroke="${L}" stroke-width="2.4"/><path d="M44 52c-10 0-16-6-17-15 10 0 16 6 17 15z" fill="${L}" fill-opacity=".25" stroke="${L}" stroke-width="2"/><path d="M44 46c1-10 7-16 17-17-1 10-7 16-17 17z" fill="${L}" fill-opacity=".25" stroke="${L}" stroke-width="2"/><circle cx="44" cy="33" r="5" fill="${G}"/></svg>`,
  mJourney: `<svg viewBox="0 0 88 88" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8 58c10-4 14 4 22 0" stroke="${G}" stroke-width="2.4"/><circle cx="40" cy="47" r="11" stroke="${G}" stroke-width="2.4"/><circle cx="40" cy="47" r="6" stroke="#D2483A" stroke-width="1.4" opacity=".7"/><path d="M50 58c8 3 12-3 18 0" stroke="${G}" stroke-width="2.4"/><path d="M68 58c4-10 8-18 14-22" stroke="${L}" stroke-width="2"/><circle cx="82" cy="35" r="3.5" fill="${P}"/></svg>`,
  mAbout: `<svg viewBox="0 0 88 88" aria-hidden="true" fill="none" stroke-linecap="round"><path d="M14 74h60" stroke="${T}" stroke-width="2"/><path d="M26 74c0-14-4-24-8-32M38 74c0-18 0-30-2-40M50 74c0-18 0-30 2-40M62 74c0-14 4-24 8-32" stroke="${L}" stroke-width="2.2"/><circle cx="18" cy="40" r="4" fill="${P}"/><circle cx="36" cy="32" r="4" fill="${G}"/><circle cx="52" cy="32" r="4" fill="${P}"/><circle cx="70" cy="40" r="4" fill="${G}"/></svg>`,
  mContact: `<svg viewBox="0 0 88 88" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M16 22h56a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H40l-12 10V60H16a6 6 0 0 1-6-6V28a6 6 0 0 1 6-6z" stroke="${T}" stroke-width="2.2"/><path d="M44 52V40" stroke="${L}" stroke-width="2"/><path d="M44 40c-5-1-7-5-6-9 5 0 7 4 6 9zM44 40c5-1 7-5 6-9-5 0-7 4-6 9z" fill="${P}" fill-opacity=".5" stroke="${P}" stroke-width="1.6"/></svg>`
};
const wa = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappText)}`;
const config = JSON.stringify({ email: site.email, whatsapp: site.whatsapp, whatsappDisplay: site.whatsappDisplay, web3formsKey: site.web3formsKey });
const schema = `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "MedicalOrganization", name: "Lifora", url: site.domain, logo: site.domain + "/assets/img/icon-512.png", email: site.email, telephone: "+" + site.whatsapp, areaServed: "Worldwide", slogan: site.tagline })}</script>`;

const pagesDir = path.join(root, "src/pages");
for (const f of fs.readdirSync(pagesDir).filter((f) => f.endsWith(".html"))) {
  let src = fs.readFileSync(path.join(pagesDir, f), "utf8");
  const m = src.match(/^<!--(\{[\s\S]*?\})-->\s*/);
  const meta = m ? JSON.parse(m[1]) : {};
  if (m) src = src.slice(m[0].length);
  const urlPath = f === "index.html" ? "/" : "/" + f.replace(/\.html$/, "");
  let html = part("head") + part("header") + src + part("footer");
  html = html
    .replace(/\{\{cur:(\w+)\}\}/g, (_, p) => (p === meta.page ? 'aria-current="page"' : ""))
    .replace(/\{\{icon:(\w+)\}\}/g, (_, n) => icons[n] || "")
    .replace(/\{\{(\w+)\}\}/g, (_, k) => ({ title: meta.title, description: meta.description, page: meta.page, path: urlPath, dockState: meta.page === "home" ? " hidden" : "", wa, config, schema: meta.page === "home" ? schema : "", year: new Date().getFullYear(), ...site })[k] ?? `{{${k}}}`);
  // the 404 page is served from any URL, so its links must start at the site root
  if (f === "404.html") html = html.replace(/(href|src)="(assets\/|[a-z-]+\.html)/g, '$1="/$2');
  fs.writeFileSync(path.join(root, "public", f), html);
  console.log("built public/" + f);
}
