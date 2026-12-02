// Builds public/*.html from src/pages/*.html + src/partials. Run: node tools/build.js
// Edit contact details in src/site.json; edit page text in src/pages.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const site = JSON.parse(fs.readFileSync(path.join(root, "src/site.json"), "utf8"));
const part = (n) => fs.readFileSync(path.join(root, "src/partials", n + ".html"), "utf8");
const icons = {
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4 5.2 5.2 0 0 0 3.2.7 2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  leaf: '<svg class="leaf" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 26C6 14 14 6 27 5c0 13-8 21-21 21z"/><path d="M6 26 18 14"/></svg>',
  seed: '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M16 28V14"/><path d="M16 18c-6 0-9-4-9-9 6 0 9 4 9 9z"/><path d="M16 15c0-5 3-9 9-9 0 5-3 9-9 9z"/></svg>',
  flower: '<svg class="flower" viewBox="0 0 40 40" aria-hidden="true"><g fill="#D9779A">' + [0,72,144,216,288].map(a=>`<ellipse cx="20" cy="10" rx="5.5" ry="8.5" transform="rotate(${a} 20 20)"/>`).join("") + '</g><circle cx="20" cy="20" r="4.5" fill="#D9A13A"/></svg>',
  flowerGold: '<svg class="flower" viewBox="0 0 40 40" aria-hidden="true"><g fill="#D9A13A">' + [0,72,144,216,288].map(a=>`<ellipse cx="20" cy="10" rx="5.5" ry="8.5" transform="rotate(${a} 20 20)"/>`).join("") + '</g><circle cx="20" cy="20" r="4.5" fill="#063F3C"/></svg>',
  sprig: '<svg class="sprig" viewBox="0 0 200 200" aria-hidden="true" fill="none" stroke="#2E9469" stroke-width="3" stroke-linecap="round"><path d="M20 190C70 140 110 90 180 20"/><path d="M60 148c-20-4-34-18-38-40 22 2 36 16 38 40zM92 112c-4-22 4-40 24-52 6 22-2 40-24 52zM110 92c18-12 38-12 56 0-18 14-38 14-56 0zM140 58c-6-18 0-34 16-44 6 18 0 34-16 44z" fill="#7DC69A" fill-opacity=".35"/></svg>'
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
    .replace(/\{\{(\w+)\}\}/g, (_, k) => ({ title: meta.title, description: meta.description, page: meta.page, path: urlPath, wa, config, schema: meta.page === "home" ? schema : "", year: new Date().getFullYear(), ...site })[k] ?? `{{${k}}}`);
  // the 404 page is served from any URL, so its links must start at the site root
  if (f === "404.html") html = html.replace(/(href|src)="(assets\/|[a-z-]+\.html)/g, '$1="/$2');
  fs.writeFileSync(path.join(root, "public", f), html);
  console.log("built public/" + f);
}
