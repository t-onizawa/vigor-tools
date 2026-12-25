#!/usr/bin/env node
// 新規祭り追加の機械的な後処理をまとめる（LLM不要）。
//
//   node matsuri/scripts/finalize-additions.js prepare <slug...> [--date YYYY-MM-DD]
//     commit前：静的コンテンツ生成 → ハブ・検索インデックス再生成 → sitemap.xml追記（祭りページ＋都道府県ハブ。既存は重複追記しない）→ sitemap未掲載ページの警告
//     → 反映確認。1つでも失敗すれば終了コード1。
//   node matsuri/scripts/finalize-additions.js notify <slug...> [--urls <url>...]
//     push・Pages反映後：本番が200のURLだけをIndexNowへ一括通知する。失敗しても公開には影響しない（終了コード0）。
//   node matsuri/scripts/finalize-additions.js x-draft <slug...> [--date YYYY-MM-DD] [--links first|all]
//     X投稿下書きを標準出力へ出す（既定は全件リンク付き）。
//
// sitemap.xmlへの書き込みは、追加したページ分を`</urlset>`直前へ追記するだけ（root CLAUDE.md の例外ルール）。

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { submitLive } = require("./lib/indexnow");

const ORIGIN = "https://vigorlab.net";
const MATSURI = path.join(__dirname, "..");
const SITEMAP = path.join(MATSURI, "..", "sitemap.xml");
const HUB_SCRIPTS = [
  "generate-feature-hub-pages.js",
  "generate-prefecture-hub-pages.js",
  "generate-region-hub-pages.js",
  "generate-month-hub-pages.js",
  "generate-search-index.js"
];

const todayJst = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date());
const festivalUrl = (slug) => `${ORIGIN}/matsuri/festivals/${slug}/`;
const runScript = (name, extra = []) => execFileSync("node", [path.join(__dirname, name), ...extra], { stdio: "inherit" });

function loadFestival(slug) {
  const source = fs.readFileSync(path.join(MATSURI, "festivals", slug, "data.js"), "utf8");
  return new Function(`${source}\nreturn FESTIVAL;`)();
}

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const slugs = [];
  const opts = { urls: [] };
  for (let i = 0; i < rest.length; i += 1) {
    if (rest[i] === "--date") opts.date = rest[++i];
    else if (rest[i] === "--links") opts.links = rest[++i];
    else if (rest[i] === "--urls") {
      while (rest[i + 1] && !rest[i + 1].startsWith("--")) opts.urls.push(rest[++i]);
    } else slugs.push(rest[i]);
  }
  return { command, slugs, opts };
}

function requireSlugs(slugs) {
  if (slugs.length === 0) throw new Error("slug を1つ以上指定してください");
  slugs.forEach((slug) => {
    ["data.js", "index.html"].forEach((file) => {
      if (!fs.existsSync(path.join(MATSURI, "festivals", slug, file))) throw new Error(`festivals/${slug}/${file} がありません`);
    });
  });
}

function appendSitemap(slugs, date) {
  let xml = fs.readFileSync(SITEMAP, "utf8");
  const added = [];
  slugs.forEach((slug) => {
    const loc = festivalUrl(slug);
    if (xml.includes(`<loc>${loc}</loc>`)) return;
    const entry = `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${date}</lastmod><changefreq>yearly</changefreq><priority>0.7</priority>\n  </url>\n`;
    xml = xml.replace("</urlset>", `${entry}</urlset>`);
    added.push(loc);
  });
  // 都道府県ハブ（新しい県が増えると自動生成される）。既存ハブと同じテンプレートで追記する
  fs.readdirSync(path.join(MATSURI, "prefectures"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(MATSURI, "prefectures", d.name, "index.html")))
    .forEach((d) => {
      const loc = `${ORIGIN}/matsuri/prefectures/${d.name}/`;
      if (xml.includes(`<loc>${loc}</loc>`)) return;
      const entry = `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${date}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>\n`;
      xml = xml.replace("</urlset>", `${entry}</urlset>`);
      added.push(loc);
    });
  if (added.length) fs.writeFileSync(SITEMAP, xml);
  return added;
}

// 実在するのにsitemapに無いページを検出する（警告のみ。自動追記はしない）。
// 利用者ごとの内容を出す favorites はインデックス不要なので除外。
const SITEMAP_EXEMPT = new Set([`${ORIGIN}/matsuri/favorites/`]);
function findUnlistedPages() {
  const xml = fs.readFileSync(SITEMAP, "utf8");
  const found = [];
  const walk = (dir) => {
    fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) return walk(full);
      if (e.name !== "index.html") return;
      const rel = path.relative(MATSURI, path.dirname(full)).split(path.sep).filter(Boolean).join("/");
      const url = `${ORIGIN}/matsuri/${rel ? `${rel}/` : ""}`;
      if (!SITEMAP_EXEMPT.has(url) && !xml.includes(`<loc>${url}</loc>`)) found.push(url);
    });
  };
  walk(MATSURI);
  return found.sort();
}

function verifyPrepared(slugs) {
  const problems = [];
  const searchIndex = fs.readFileSync(path.join(MATSURI, "shared", "search-index.js"), "utf8");
  const slugList = fs.readFileSync(path.join(MATSURI, "shared", "festival-slugs.js"), "utf8");
  const sitemap = fs.readFileSync(SITEMAP, "utf8");
  slugs.forEach((slug) => {
    const html = fs.readFileSync(path.join(MATSURI, "festivals", slug, "index.html"), "utf8");
    const data = loadFestival(slug);
    if (data.id !== slug) problems.push(`${slug}: data.js の id(${data.id}) と slug が不一致`);
    if (!html.includes(`<link rel="canonical" href="${festivalUrl(slug)}"`)) problems.push(`${slug}: canonical が ${festivalUrl(slug)} と不一致`);
    if (!html.includes("data-static-content")) problems.push(`${slug}: data-static-content が付いていない`);
    const hasDates = (data.yearlyInfo || []).some((y) => Array.isArray(y.dates) && y.dates.length > 0);
    if (hasDates && !html.includes("application/ld+json")) problems.push(`${slug}: 日程があるのに Event JSON-LD がない`);
    if (!searchIndex.includes(`"${slug}"`)) problems.push(`${slug}: search-index.js に未掲載`);
    if (!slugList.includes(`"${slug}"`)) problems.push(`${slug}: festival-slugs.js に未登録`);
    if (!/festival-slugs\.js/.test(html)) problems.push(`${slug}: index.html が festival-slugs.js を読み込んでいない`);
    if (!sitemap.includes(`<loc>${festivalUrl(slug)}</loc>`)) problems.push(`${slug}: sitemap.xml に未掲載`);
    // 都道府県ハブに載っているか（ハブの存在するページのみ）
    const prefHubs = fs.readdirSync(path.join(MATSURI, "prefectures"), { withFileTypes: true }).filter((d) => d.isDirectory());
    const inAnyPrefHub = prefHubs.some((d) => fs.readFileSync(path.join(MATSURI, "prefectures", d.name, "index.html"), "utf8").includes(`/festivals/${slug}/`));
    if (!inAnyPrefHub) problems.push(`${slug}: どの都道府県ハブにも掲載されていない`);
  });
  return problems;
}

function prepare(slugs, opts) {
  requireSlugs(slugs);
  const date = opts.date || todayJst();
  runScript("generate-static-content.js", slugs);
  HUB_SCRIPTS.forEach((name) => runScript(name));
  const added = appendSitemap(slugs, date);
  const problems = verifyPrepared(slugs);
  console.log(`\n[finalize] sitemap追記: ${added.length}件${added.map((u) => `\n  ${u}`).join("")}`);
  if (problems.length) {
    console.error(`[finalize] NG ${problems.length}件`);
    problems.forEach((p) => console.error(`  - ${p}`));
    return 1;
  }
  const unlisted = findUnlistedPages();
  if (unlisted.length) {
    console.warn(`[finalize] WARN: 実在するのに sitemap.xml に無いページ ${unlisted.length}件（要確認・追記は手動）`);
    unlisted.forEach((u) => console.warn(`  - ${u}`));
  }
  console.log(`[finalize] OK: ${slugs.length}件の静的化・ハブ・検索インデックス・sitemap・canonical/JSON-LD を確認`);
  return 0;
}

async function notify(slugs, opts) {
  const candidates = [...slugs.map(festivalUrl), ...opts.urls];
  if (candidates.length === 0) {
    console.log("IndexNow通知: 該当なし");
    return 0;
  }
  const result = await submitLive(candidates);
  console.log(`IndexNow通知: ${result.ok ? "成功" : result.live.length === 0 ? "送信対象なし" : "失敗"}`);
  result.live.forEach((u) => console.log(`  ${u}`));
  result.skipped.forEach((u) => console.log(`  除外(本番200でない): ${u}`));
  return 0;
}

function shortPrefecture(name) {
  return name === "北海道" ? name : String(name || "").replace(/[都府県]$/, "");
}

// 投稿テンプレートではURLは必ず独立した行。t.co変換後は一律23。
function xWeight(post) {
  let weight = 0;
  for (const ch of post.normalize("NFC").replace(/^https?:\/\/\S+$/gm, "x".repeat(23))) {
    const n = ch.codePointAt(0);
    weight += n <= 0x10ff || (n >= 0x2000 && n <= 0x200d) ||
      (n >= 0x2010 && n <= 0x201f) || (n >= 0x2032 && n <= 0x2037) ? 1 : 2;
  }
  return weight;
}

function buildDrafts(entries) {
  const render = (group, part) => [
    "【お祭り追加】" + (part ? `（${part}/2）` : ""),
    `新しいお祭りを${entries.length}件追加しました。`, "", ...group, "", "#祭り #山車 #神輿"
  ].join("\n");
  const single = render(entries);
  if (xWeight(single) <= 280) return [single];
  let best;
  let limit = 281;
  for (let i = 1; i < entries.length; i++) {
    const pair = [render(entries.slice(0, i), 1), render(entries.slice(i), 2)];
    const longest = Math.max(...pair.map(xWeight));
    if (longest < limit) {
      best = pair;
      limit = longest;
    }
  }
  if (!best) throw new Error("X投稿が2分割でも上限を超えます。手動で短縮してください。");
  return best;
}

function xDraft(slugs, opts) {
  requireSlugs(slugs);
  const date = opts.date || todayJst();
  const linkAll = opts.links !== "first";
  const entries = slugs.map((slug, i) => {
    const f = loadFestival(slug);
    const lines = [`${f.name}（${shortPrefecture(f.prefecture)}）`];
    if (i === 0 || linkAll) {
      lines.push(`${festivalUrl(slug)}?utm_source=x&utm_medium=social&utm_campaign=new_festival&utm_content=${date}`);
    }
    return lines.join("\n");
  });
  console.log(buildDrafts(entries).join("\n\n"));
  return 0;
}

async function main() {
  const { command, slugs, opts } = parseArgs(process.argv.slice(2));
  if (opts.date && !/^\d{4}-\d{2}-\d{2}$/.test(opts.date)) throw new Error("--date は YYYY-MM-DD で指定する");
  if (command === "prepare") return prepare(slugs, opts);
  if (command === "notify") return notify(slugs, opts);
  if (command === "x-draft") return xDraft(slugs, opts);
  throw new Error("usage: finalize-additions.js <prepare|notify|x-draft> <slug...>");
}

module.exports = { buildDrafts, xWeight };
if (require.main === module) main().then((code) => process.exit(code), (err) => {
  console.error(err.message);
  process.exit(1);
});
