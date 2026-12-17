// Builds public/*.html from src/pages/*.html + src/partials. Run: node tools/build.js
// Edit contact details in src/site.json; edit page text in src/pages.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const site = JSON.parse(fs.readFileSync(path.join(root, "src/site.json"), "utf8"));
const VERSION = (() => {
  const h = require("crypto").createHash("sha1"), dir = path.join(root, "public/assets");
  h.update(fs.readFileSync(path.join(dir, "css/site.css")));
  if (fs.existsSync(path.join(dir, "css/booking.css"))) h.update(fs.readFileSync(path.join(dir, "css/booking.css")));
  fs.readdirSync(path.join(dir, "js")).filter((n) => n.endsWith(".js")).sort().forEach((n) => h.update(fs.readFileSync(path.join(dir, "js", n))));
  return h.digest("hex").slice(0, 8);
})();
const part = (n) => fs.readFileSync(path.join(root, "src/partials", n + ".html"), "utf8");
const T = "#063F3C", G = "#D9A13A", L = "#2E9469", P = "#D9779A";
const icons = {
  // the four icons that pop out along the logo's semicircle
  dHome: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/></svg>',
  dJourney: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="4.5" cy="17" r="1.6" fill="currentColor"/><path d="M6 17c3 0 3-5 6-5s3 5 6 5"/><path d="M18 17c.5-3 1.5-6 3-8"/><circle cx="21" cy="8" r="1.4" fill="#D9779A" stroke="none"/></svg>',
  dAbout: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="2" fill="currentColor"/><path d="M12 7v7"/><path d="M12 14l-3.5 6.5M12 14l3.5 6.5"/><path d="M6.5 9.5 12 9l5.5.5"/></svg>',
  dCall: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 7.7 7.7l1.3-2 4 1.5v3a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3 5.5a2 2 0 0 1 2-2z"/></svg>',
  // small line illustrations for the logo menu
  mHome: `<svg viewBox="0 0 88 88" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M14 72h60" stroke="${T}" stroke-width="2"/><path d="M44 72V40" stroke="${L}" stroke-width="2.4"/><path d="M44 52c-10 0-16-6-17-15 10 0 16 6 17 15z" fill="${L}" fill-opacity=".25" stroke="${L}" stroke-width="2"/><path d="M44 46c1-10 7-16 17-17-1 10-7 16-17 17z" fill="${L}" fill-opacity=".25" stroke="${L}" stroke-width="2"/><circle cx="44" cy="33" r="5" fill="${G}"/></svg>`,
  mJourney: `<svg viewBox="0 0 88 88" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8 58c10-4 14 4 22 0" stroke="${G}" stroke-width="2.4"/><circle cx="40" cy="47" r="11" stroke="${G}" stroke-width="2.4"/><circle cx="40" cy="47" r="6" stroke="#D2483A" stroke-width="1.4" opacity=".7"/><path d="M50 58c8 3 12-3 18 0" stroke="${G}" stroke-width="2.4"/><path d="M68 58c4-10 8-18 14-22" stroke="${L}" stroke-width="2"/><circle cx="82" cy="35" r="3.5" fill="${P}"/></svg>`,
  mAbout: `<svg viewBox="0 0 88 88" aria-hidden="true" fill="none" stroke-linecap="round"><path d="M14 74h60" stroke="${T}" stroke-width="2"/><path d="M26 74c0-14-4-24-8-32M38 74c0-18 0-30-2-40M50 74c0-18 0-30 2-40M62 74c0-14 4-24 8-32" stroke="${L}" stroke-width="2.2"/><circle cx="18" cy="40" r="4" fill="${P}"/><circle cx="36" cy="32" r="4" fill="${G}"/><circle cx="52" cy="32" r="4" fill="${P}"/><circle cx="70" cy="40" r="4" fill="${G}"/></svg>`,
  mContact: `<svg viewBox="0 0 88 88" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M16 22h56a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H40l-12 10V60H16a6 6 0 0 1-6-6V28a6 6 0 0 1 6-6z" stroke="${T}" stroke-width="2.2"/><path d="M44 52V40" stroke="${L}" stroke-width="2"/><path d="M44 40c-5-1-7-5-6-9 5 0 7 4 6 9zM44 40c5-1 7-5 6-9-5 0-7 4-6 9z" fill="${P}" fill-opacity=".5" stroke="${P}" stroke-width="1.6"/></svg>`
};
const wa = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappText)}`;
const config = JSON.stringify({ email: site.email, whatsapp: site.whatsapp, whatsappDisplay: site.whatsappDisplay, web3formsKey: site.web3formsKey });
// Search and AI discoverability: per-page titles in src/seo.json, structured data (schema.org JSON-LD) and the sitemap.
const seo = JSON.parse(fs.readFileSync(path.join(root, "src/seo.json"), "utf8"));
const D = site.domain, ORG = D + "/#organization", SITE = D + "/#website";
const founders = [
  { id: "prakash", name: "Dr Prakash", title: "Co-founder" },
  { id: "sajith", name: "Dr Sajith", title: "Co-founder", degrees: ["MBBS"] },
  { id: "navneeth", name: "Dr Navneeth", title: "Honorary Director", degrees: ["MBBS", "MD"] },
  { id: "divya", name: "Dr Divya", title: "Honorary Director" }
].map((f) => ({
  "@type": "Person", "@id": `${D}/about#${f.id}`, name: f.name, honorificPrefix: "Dr", jobTitle: f.title,
  ...(f.title === "Co-founder" ? { worksFor: { "@id": ORG } } : { affiliation: { "@id": ORG } }),
  ...(f.degrees ? { hasCredential: f.degrees.map((d) => ({ "@type": "EducationalOccupationalCredential", credentialCategory: "degree", name: d })) } : {})
}));
const org = {
  "@type": "MedicalOrganization", "@id": ORG, name: "Lifora", alternateName: ["Lifora 360 Health", "Lifora360health"], url: D + "/",
  logo: { "@type": "ImageObject", url: D + "/assets/img/icon-512.png", width: 512, height: 512 }, image: D + "/assets/img/og.jpg",
  description: "Lifora is a doctor-led online care team. Doctors and health coaches walk with people at home, through food, movement, sleep and a calmer mind, alongside the right medical care. Online, worldwide.",
  slogan: site.tagline, email: site.email, telephone: "+" + site.whatsapp, areaServed: { "@type": "Place", name: "Worldwide" },
  contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", telephone: "+" + site.whatsapp, email: site.email, url: D + "/contact", availableLanguage: ["English"], areaServed: "Worldwide" }],
  founder: founders.filter((f) => f.jobTitle === "Co-founder").map((f) => ({ "@id": f["@id"] })),
  member: founders.filter((f) => f.jobTitle !== "Co-founder").map((f) => ({ "@type": "OrganizationRole", roleName: "Honorary Director", member: { "@id": f["@id"] } })),
  knowsAbout: ["Type 2 diabetes", "High blood pressure", "Thyroid disorders", "Fatty liver", "High cholesterol", "Weight management", "Gut health", "Dysbiosis", "SIBO and SIFO", "Irritable bowel syndrome (IBS)", "GERD", "Food intolerance", "PMOS (formerly called PCOS)", "Migraine", "Sleep", "Memory and focus", "Mood and counselling", "Muscle and strength", "Nutrient deficiencies", "GLP-1 treatment", "Lifestyle medicine"]
};
const website = { "@type": "WebSite", "@id": SITE, url: D + "/", name: "Lifora", inLanguage: "en", publisher: { "@id": ORG } };
const faqFrom = (html) => [...html.matchAll(/<details><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)].map((m) => ({ "@type": "Question", name: m[1].trim(), acceptedAnswer: { "@type": "Answer", text: m[2].trim() } }));
const schemaFor = (f, meta, info, url, html) => {
  if (info.noindex) return "";
  const page = { "@type": info.type || "WebPage", "@id": url + "#webpage", url, name: meta.title, description: meta.description, inLanguage: "en", isPartOf: { "@id": SITE }, about: { "@id": ORG }, primaryImageOfPage: D + "/assets/img/og.jpg" };
  const graph = [org, website, page];
  if (info.crumb) {
    page.breadcrumb = { "@id": url + "#breadcrumb" };
    graph.push({ "@type": "BreadcrumbList", "@id": url + "#breadcrumb", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: D + "/" }, { "@type": "ListItem", position: 2, name: info.crumb, item: url }] });
  }
  if (f === "about.html") { page.mainEntity = { "@id": ORG }; graph.push(...founders); }
  const faq = faqFrom(html);
  if (faq.length) graph.push({ "@type": "FAQPage", "@id": url + "#faq", url, isPartOf: { "@id": SITE }, mainEntity: faq });
  // "<" is escaped so page text can never close the script tag early
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}</script>`;
};
const lastmod = (file) => {
  try { return require("child_process").execSync(`git log -1 --format=%cs -- "${file}"`, { cwd: root }).toString().trim() || new Date().toISOString().slice(0, 10); }
  catch { return new Date().toISOString().slice(0, 10); }
};
const sitemap = [];
// Legal facts still in [square brackets] are placeholders: they show highlighted on the page and the build warns about each one.
const todo = Object.entries(site).filter(([k, v]) => typeof v === "string" && /^\[.*\]$/.test(v));
todo.forEach(([k, v]) => console.warn(`warning: src/site.json "${k}" is still a placeholder: ${v}`));
const siteShown = { ...site, ...Object.fromEntries(todo.map(([k, v]) => [k, `<mark class="todo">${v}</mark>`])) };

const pagesDir = path.join(root, "src/pages");
for (const f of fs.readdirSync(pagesDir).filter((f) => f.endsWith(".html"))) {
  let src = fs.readFileSync(path.join(pagesDir, f), "utf8");
  const m = src.match(/^<!--(\{[\s\S]*?\})-->\s*/);
  const info = seo[f] || {};
  const meta = { ...(m ? JSON.parse(m[1]) : {}), ...(info.title ? { title: info.title } : {}), ...(info.description ? { description: info.description } : {}) };
  if (m) src = src.slice(m[0].length);
  const urlPath = f === "index.html" ? "/" : "/" + f.replace(/\.html$/, "");
  const schema = schemaFor(f, meta, info, site.domain + urlPath, src);
  if (!info.noindex) sitemap.push({ loc: site.domain + urlPath, lastmod: lastmod("src/pages/" + f), priority: f === "index.html" ? "1.0" : info.legal ? "0.3" : "0.8" });
  let html = part("head") + part("header") + src.replace("{{legalnav}}", part("legal-nav")) + part("footer");
  html = html
    .replace(/\{\{cur:(\w+)\}\}/g, (_, p) => (p === meta.page ? 'aria-current="page"' : ""))
    .replace(/\{\{icon:(\w+)\}\}/g, (_, n) => icons[n] || "")
    .replace(/\{\{(\w+)\}\}/g, (_, k) => ({ title: meta.title, description: meta.description, page: meta.page, path: urlPath, dockState: meta.page === "home" ? " hidden" : "", bookingVersion: VERSION, wa, config, schema, robots: info.noindex ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1", year: new Date().getFullYear(), ...siteShown })[k] ?? `{{${k}}}`);
  // the 404 page is served from any URL, so its links must start at the site root
  if (f === "404.html") html = html.replace(/(href|src)="(assets\/|[a-z-]+\.html)/g, '$1="/$2');
  // a fingerprint of the site's own CSS and scripts, so a returning browser never mixes an old stylesheet with new pages
  html = html.replace(/(assets\/(?:css\/site\.css|js\/site\.js))"/g, `$1?v=${VERSION}"`);
  fs.writeFileSync(path.join(root, "public", f), html);
  console.log("built public/" + f);
}
const order = ["/", "/how-it-works", "/about", "/contact", "/privacy", "/terms", "/refunds", "/medical-disclaimer", "/grievance"];
sitemap.sort((a, b) => order.indexOf(a.loc.slice(site.domain.length)) - order.indexOf(b.loc.slice(site.domain.length)));
fs.writeFileSync(path.join(root, "public/sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`).join("\n")}\n</urlset>\n`);
console.log("built public/sitemap.xml");
