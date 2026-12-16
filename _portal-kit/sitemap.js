#!/usr/bin/env node
/* 4ポータルのURLを、ルートのsitemap.xmlの末尾に反映する。ポータル以外の<url>は変更しない。 */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const PORTALS = ["onsen", "michi-no-eki", "shachuhaku", "station", "municipality"];
const file = path.join(ROOT, "sitemap.xml");
const xml = fs.readFileSync(file, "utf8");
const own = new RegExp(`\\s*<url>\\s*<loc>https://vigorlab\\.net/(?:${PORTALS.join("|")})/[^<]*</loc>[\\s\\S]*?</url>`, "g");
const previous = new Map([...(xml.match(own) || [])].map((b) => [b.match(/<loc>([^<]+)/)[1], b.match(/<lastmod>([^<]+)/)[1]]));
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const urls = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (e.isDirectory()) walk(`${dir}/${e.name}`);
    else if (e.name === "index.html") urls.push(`https://vigorlab.net/${dir}/`);
  }
};
PORTALS.forEach(walk);
const blocks = urls.sort().map((u) => {
  const depth = u.replace("https://vigorlab.net/", "").split("/").length - 1;
  return `\n  <url>\n    <loc>${u}</loc>\n    <lastmod>${previous.get(u) || today}</lastmod>\n    <changefreq>${depth === 1 ? "weekly" : "monthly"}</changefreq>\n    <priority>${depth === 1 ? "0.8" : "0.6"}</priority>\n  </url>`;
}).join("");
fs.writeFileSync(file, xml.replace(own, "").replace(/\s*<\/urlset>\s*$/, `${blocks}\n</urlset>\n`));
console.log(`sitemap: portal URLs ${urls.length} (新規 ${urls.filter((u) => !previous.has(u)).length})`);
