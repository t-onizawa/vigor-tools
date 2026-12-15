#!/usr/bin/env node
/* 4つの地域ポータルを {portal}/data/items.json（唯一の正）から生成する。何度実行しても同じ結果になる。 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const ORIGIN = "https://vigorlab.net";
const PORTALS = {
  onsen: {
    name: "日帰り温泉", type: "DaySpa", unit: "施設",
    title: "日帰り温泉の営業時間と料金",
    lead: "営業時間、料金、定休日を公式ページで確認して並べています。確認できない項目は「未確認」のままにします。",
    facts: [["hours", "営業時間"], ["fee", "料金"], ["closed", "定休日"], ["parking", "駐車場"]]
  },
  "michi-no-eki": {
    name: "道の駅", type: "TouristInformationCenter", unit: "駅",
    title: "全国の道の駅一覧",
    lead: "国土交通省の一覧にある全駅を都道府県ごとに掲載しています。住所、電話、駐車台数、設備は、公式ページで確認できた駅から順に追加しています。",
    facts: [["address", "住所"], ["tel", "電話"], ["parking", "駐車場"]]
  },
  "shachuhaku": {
    name: "車中泊スポット", type: "Campground", unit: "か所",
    title: "車中泊できる場所の料金と利用時間",
    lead: "宿泊利用を認めている有料の区画を、施設の公式ページで確認して掲載しています。",
    facts: [["fee", "料金"], ["checkIn", "受付"], ["checkOut", "出発"], ["capacity", "区画"]]
  },
  municipality: {
    name: "市町村", type: "AdministrativeArea", unit: "市区町村",
    title: "市区町村から祭り・温泉・道の駅を探す",
    lead: "全国の市区町村を入口に、その地域の祭り、日帰り温泉、道の駅、車中泊スポットをまとめてたどれます。",
    facts: []
  }
};
const DETAIL_LABELS = [["address", "住所"], ["tel", "電話"], ["hours", "営業時間"], ["closed", "定休日"], ["fee", "料金"], ["checkIn", "受付時間"], ["checkOut", "出発時間"], ["capacity", "区画・台数"], ["access", "アクセス"], ["parking", "駐車場"]];
const REGIONS = [["北海道", ["北海道"]], ["東北", ["青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県"]], ["関東", ["茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県"]], ["中部", ["新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県"]], ["近畿", ["三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県"]], ["中国", ["鳥取県", "島根県", "岡山県", "広島県", "山口県"]], ["四国", ["徳島県", "香川県", "愛媛県", "高知県"]], ["九州・沖縄", ["福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"]]];

// 公的データの出典表示（公共データ利用規約 PDL1.0 の条件）
const gov = (label, url) => `<a href="${url}" rel="noopener">${label}</a>`;
const SOUMU = gov("「全国地方公共団体コード」（総務省）", "https://www.soumu.go.jp/denshijiti/code.html");
const ATTRIBUTION = {
  onsen: `各施設の公式ページで確認した内容を掲載しています。市区町村は${SOUMU}を加工して作成しています。`,
  "michi-no-eki": `${gov("「道の駅」一覧（国土交通省）", "https://www.mlit.go.jp/road/Michi-no-Eki/list.html")}を加工して作成。住所などの詳細は、関東・甲信は${gov("関東「道の駅」公式ホームページ", "https://www.kanto-michinoeki.jp/")}、そのほかは各駅の公式ページで確認し、出典を各ページに掲載しています。市区町村は${SOUMU}を加工して作成しています。`,
  shachuhaku: `各施設の公式ページで確認した内容を掲載しています。市区町村は${SOUMU}を加工して作成しています。`,
  municipality: `${SOUMU}と${gov("住民基本台帳に基づく人口（総務省）", "https://www.soumu.go.jp/main_sosiki/jichi_gyousei/daityo/jinkou_jinkoudoutai-setaisuu.html")}を加工して作成しています。`
};

const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const val = (v) => (v === null || v === undefined || v === "" ? '<span class="na">未確認</span>' : esc(v));
// 料金・営業時間は区切りで改行する。料金は「・」の単位で折り返し、金額の途中で切れないようにする
const phrase = (line) => (line.includes("円") && line.includes("・") ? line.split(/(?<=・)/).map((x) => `<span class="nb">${x}</span>`).join("") : line);
const lines = (v) => val(v).split("／").map(phrase).join("<br>");
// 出典は長いURLをそのまま見せず、サイト名で示す
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
const load = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p, "data", "items.json"), "utf8"));
const data = Object.fromEntries(Object.keys(PORTALS).map((p) => [p, load(p)]));
const muni = new Map(data.municipality.items.map((m) => [m.id, m]));
const prefSlug = new Map(data.municipality.items.map((m) => [m.prefecture, m.prefSlug]));
const prefNames = REGIONS.flatMap((r) => r[1]);

// MATSURIの祭りを市区町村コードにひもづける（MATSURI側は読むだけ）
const festivals = [];
for (const slug of fs.readdirSync(path.join(ROOT, "matsuri", "festivals"))) {
  const f = path.join(ROOT, "matsuri", "festivals", slug, "data.js");
  if (!fs.existsSync(f)) continue;
  const F = new Function(`${fs.readFileSync(f, "utf8")}\nreturn FESTIVAL;`)();
  const city = String(F.city || "");
  const forms = [city, ...[...city.slice(0, 8)].map((c, i) => (c === "郡" ? city.slice(i + 1) : null)).filter(Boolean)];
  const hit = data.municipality.items.filter((m) => m.prefecture === F.prefecture && forms.some((x) => x.startsWith(m.name))).sort((a, b) => b.name.length - a.name.length)[0];
  const mr = (F.constantInfo && F.constantInfo.mapReference) || {};
  if (hit) festivals.push({ id: slug, name: F.name, municipalityCode: hit.id, season: F.constantInfo.schedulePattern, lat: typeof mr.lat === "number" ? mr.lat : undefined, lng: typeof mr.lng === "number" ? mr.lng : undefined });
}

const hasDetail = (portal, it) => portal !== "michi-no-eki" || Boolean(it.address);
// 道の駅は読みのローマ字（slug）を使う。一度付けたslugは変えない
const detailPath = (portal, it) => `/${portal}/spots/${it.slug || it.id}/`;
const muniLinks = new Map();
const addLink = (code, key, item) => {
  if (!code) return;
  if (!muniLinks.has(code)) muniLinks.set(code, { festival: [], onsen: [], "michi-no-eki": [], "shachuhaku": [] });
  muniLinks.get(code)[key].push(item);
};
festivals.forEach((f) => addLink(f.municipalityCode, "festival", f));
["onsen", "michi-no-eki", "shachuhaku"].forEach((p) => data[p].items.forEach((i) => addLink(i.municipalityCode, p, i)));
const muniPath = (m) => `/municipality/${m.prefSlug}/${m.id}/`;
// 市区町村の個別ページは、掲載リンクが2件以上あるところだけ作る
const hasMuniPage = (code) => muniLinks.has(code) && Object.values(muniLinks.get(code)).reduce((n, list) => n + list.length, 0) >= 2;


// 近くの祭り・施設へのリンク（相互リンク）。座標が無いものは同じ市区町村→市区町村の代表点の近さで拾う
const NEAR = require("./nearby");
const entities = NEAR.makeEntities({ data, festivals, detailPath, hasDetail });
function relatedFacility(portal, it) {
  const self = entities.find((e) => e.type === portal && e.id === it.id);
  const groups = self ? NEAR.nearby(entities, self, ["festival", "michi-no-eki", "onsen", "shachuhaku"].filter((t) => t !== portal)) : {};
  const m = muni.get(it.municipalityCode);
  const btn = m && hasMuniPage(m.id) ? `<p><a class="button ghost" href="${muniPath(m)}" data-nearby="municipality" data-portal="${portal}" data-item="${esc(it.id)}" data-target="${m.id}">${esc(m.name)}のページを見る</a></p>` : "";
  return NEAR.nearbyHtml(portal, it.id, groups) + btn;
}
// 地域の地図（assets/maps.js が遅延読み込み）。ピンは緯度経度が分かっているものだけ
const MUNI_GEO = fs.existsSync(path.join(__dirname, "muni-geo.json")) ? JSON.parse(fs.readFileSync(path.join(__dirname, "muni-geo.json"), "utf8")) : {};
const pinsByPref = new Map();
for (const e of entities) {
  if (!e.exact) continue;
  const m = muni.get(e.code);
  if (!m) continue;
  if (!pinsByPref.has(m.prefecture)) pinsByPref.set(m.prefecture, []);
  pinsByPref.get(m.prefecture).push({ t: e.type, i: e.id, n: e.name, u: e.url, lat: e.pos[0], lng: e.pos[1] });
}
const havKm = (a, b) => { const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r; const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
function mapHtml(pref, portal, opt = {}) {
  const pins = pinsByPref.get(pref) || [];
  const slug = prefSlug.get(pref);
  if (!pins.length || !slug) return "";
  if (opt.center && !pins.some((p) => havKm(opt.center, [p.lat, p.lng]) <= opt.radius)) return "";
  const c = opt.center ? ` data-center="${opt.center[0]},${opt.center[1]}" data-radius-km="${opt.radius}" data-center-label="${esc(opt.label || "")}" data-zoom="12"` : "";
  return `<h2>地図で見る</h2><div class="geo-map" data-pins="/assets/pins/${slug}.json" data-portal="${portal}"${c}><p class="geo-map-note">地図は画面を下にスクロールすると読み込まれます。</p></div><script src="/assets/maps.js" defer></script>`;
}

// 祭り詳細ページ（静的HTML）に「近くの道の駅・温泉・車中泊」を書き込む。マーカーで囲み、何度実行しても同じ結果になる
function injectFestivalNearby() {
  let n = 0;
  for (const f of festivals) {
    const file = path.join(ROOT, "matsuri", "festivals", f.id, "index.html");
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, "utf8");
    const self = entities.find((e) => e.type === "festival" && e.id === f.id);
    const groups = self ? NEAR.nearby(entities, self, ["michi-no-eki", "onsen", "shachuhaku"]) : {};
    const m = muni.get(f.municipalityCode);
    const muniLink = m && hasMuniPage(m.id) ? `<p><a class="nearby-muni" href="${muniPath(m)}" data-nearby="municipality" data-portal="matsuri" data-item="${esc(f.id)}" data-target="${m.id}">${esc(m.name)}の祭り・温泉・道の駅をまとめて見る</a></p>` : "";
    const inner = NEAR.nearbyHtml("matsuri", f.id, groups, "nearby-list").replace(/<h2>/g, '<h3 class="nearby-subhead">').replace(/<\/h2>/g, "</h3>");
    const block = inner || muniLink ? `<!--nearby:start--><section class="info-section nearby-section" id="nearby-section" aria-labelledby="nearby-heading"><h2 id="nearby-heading">この祭りの近くで</h2>${inner}${muniLink}<script src="/assets/consult.js" defer></script></section><!--nearby:end-->` : "<!--nearby:start--><!--nearby:end-->";
    let next;
    if (html.includes("<!--nearby:start-->")) next = html.replace(/<!--nearby:start-->[\s\S]*?<!--nearby:end-->/, () => block);
    else {
      const at = html.indexOf('<section class="info-section" id="related-festivals-section"');
      if (at < 0) continue;
      next = html.slice(0, at) + block + html.slice(at);
    }
    if (next !== html) { fs.writeFileSync(file, next); n++; }
  }
  return n;
}

const written = new Set();
function out(rel, body) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== body) fs.writeFileSync(file, body);
  written.add(file);
}

// CSSを変えたら自動でURLが変わるようにする（キャッシュされた古いCSSが当たらないように）
const CSS_VERSION = require("crypto").createHash("sha1").update(fs.readFileSync(path.join(__dirname, "portal.css"))).digest("hex").slice(0, 8);
const ld = (o) =>`<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

function page(portal, { url, title, description, h1, lead, crumbs, body, entity, confirmation, search, tool = "" }) {
  const graph = [
    {
      "@type": "WebPage", "@id": ORIGIN + url, url: ORIGIN + url, name: h1, inLanguage: "ja",
      ...(confirmation ? { lastReviewed: confirmation.confirmedDate, dateModified: confirmation.confirmedDate, citation: confirmation.sources } : {}),
      ...(entity ? { mainEntity: entity } : {})
    },
    { "@type": "BreadcrumbList", itemListElement: crumbs.map(([name, u], i) => ({ "@type": "ListItem", position: i + 1, name, item: ORIGIN + u })) }
  ];
  const nav = Object.entries(PORTALS).map(([k, p]) => `<a class="nav" href="/${k}/"${k === portal ? ' aria-current="page"' : ""}>${k === "shachuhaku" ? "車中泊" : p.name}</a>`).join("");
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${ORIGIN}${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${ORIGIN}${url}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap">
<link rel="stylesheet" href="/${portal}/assets/portal.css?v=${CSS_VERSION}">
<script src="/assets/analytics.js" defer></script>
${ld({ "@context": "https://schema.org", "@graph": graph })}
</head>
<body data-portal="${portal}">
<header class="bar"><div class="wrap"><a class="brand" href="/">VIGOR LAB</a><nav>${nav}<a class="nav" href="/matsuri/">祭り</a></nav></div></header>
<div class="hero"><div class="wrap"><p class="crumb">${crumbs.map(([n, u], i) => (i === crumbs.length - 1 ? esc(n) : `<a href="${u}">${esc(n)}</a>`)).join('<span aria-hidden="true">›</span>')}</p><h1>${esc(h1)}</h1><p class="lead">${esc(lead)}</p>${tool}</div></div>
<main class="wrap">
${body}
</main>
<footer><div class="wrap">掲載内容は確認日時点の情報です。お出かけの前に公式の発表をご確認ください。確認できていない項目は「未確認」と表示し、推測では埋めません。<br>${ATTRIBUTION[portal]}</div></footer>
${search ? `<script src="/${portal}/assets/filter.js" defer></script>` : ""}
</body>
</html>
`;
}

function rowHtml(portal, it) {
  const cfg = PORTALS[portal];
  const href = hasDetail(portal, it) ? detailPath(portal, it) : it.officialUrl;
  const external = href && href.startsWith("http");
  const m = muni.get(it.municipalityCode);
  const facts = hasDetail(portal, it)
    ? `<dl class="facts">${cfg.facts.map(([k, l]) => `<div><dt>${l}</dt><dd>${lines(it[k])}</dd></div>`).join("")}</dl>`
    : "";
  const tags = it.features && it.features.length ? `<ul class="tags">${it.features.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
  const text = [it.name, it.prefecture, it.city, ...(it.features || [])].join(" ");
  return `<li class="row" data-text="${esc(text)}"><h3><a href="${esc(href)}"${external ? ' rel="noopener"' : ""}>${esc(it.name)}</a></h3><div class="where">${esc(it.prefecture)} ${m && hasMuniPage(m.id) ? `<a href="${muniPath(m)}">${esc(it.city || m.name)}</a>` : esc(it.city || "")}${external ? "（公式ページへ）" : ""}</div>${facts}${tags}</li>`;
}

const searchBox = (label) => `<div class="finder"><input id="q" class="search" type="search" aria-label="一覧を絞り込む" placeholder="名前・市町村・設備で絞り込む"><p class="count">${label}</p><p class="count" id="hit" aria-live="polite"></p></div>`;

function areas(portal, counts, hrefOf) {
  return REGIONS.map(([region, prefs]) => {
    const items = prefs.filter((p) => counts.get(p)).map((p) => `<li><a href="${hrefOf(p)}"><span>${p}</span><small>${counts.get(p)}</small></a></li>`);
    return items.length ? `<h2>${region}</h2><ul class="areas">${items.join("")}</ul>` : "";
  }).join("");
}

// 場所の地図・Googleマップ・AI相談。質問文はこのページに載っている確認済みの事実だけで作る
const AI_SERVICES = [["chatgpt", "ChatGPTに相談", (q) => `https://chatgpt.com/?q=${encodeURIComponent(q)}`], ["claude", "Claudeに相談", (q) => `https://claude.ai/new?q=${encodeURIComponent(q)}`], ["gemini", "Geminiに相談", () => "https://gemini.google.com/app"]];
function consultPrompt(portal, it) {
  const where = it.address || `${it.prefecture}${it.city || ""}`;
  const facts = [it.hours && `営業時間は${it.hours}`, it.fee && `料金は${it.fee}`, it.checkIn && `受付は${it.checkIn}`, it.closed && `定休日・休業は${it.closed}`, it.parking && `駐車場は${it.parking}`].filter(Boolean);
  const known = facts.length ? `掲載されている情報（${it.confirmation.confirmedDate}確認）：${facts.join("、")}。` : "";
  const name = portal === "michi-no-eki" && !it.name.startsWith("道の駅") ? `道の駅${it.name}` : it.name;
  const ask = {
    "onsen": "この温泉の日帰り入浴に行く予定です。近くで一緒に立ち寄れる道の駅・車中泊スポット・お祭りを、移動の目安とあわせて教えてください。",
    "michi-no-eki": "この道の駅に立ち寄る予定です。近くの温泉・車中泊スポット・お祭りと、見どころを教えてください。",
    "shachuhaku": "ここでの車中泊を考えています。近くの温泉・買い出し先・翌日に寄れる観光やお祭りを教えてください。"
  }[portal];
  return `「${name}」（${where}）について。${known}${ask}最新の情報は公式サイトで確認したいので、根拠にした情報源も示してください。`;
}
function mapUrl(it) {
  if (typeof it.lat === "number" && typeof it.lng === "number") return `https://www.google.com/maps/search/?api=1&query=${it.lat},${it.lng}`;
  if (it.address) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(it.address)}`;
  return null;
}
function placeHtml(portal, it) {
  const hasXY = typeof it.lat === "number" && typeof it.lng === "number";
  const g = mapUrl(it);
  const prompt = consultPrompt(portal, it);
  const d = 0.006;
  const embed = hasXY ? `<iframe class="map-frame" title="${esc(it.name)}の地図" loading="lazy" referrerpolicy="no-referrer" src="https://www.openstreetmap.org/export/embed.html?bbox=${(it.lng - d).toFixed(5)}%2C${(it.lat - d).toFixed(5)}%2C${(it.lng + d).toFixed(5)}%2C${(it.lat + d).toFixed(5)}&amp;layer=mapnik&amp;marker=${it.lat}%2C${it.lng}"></iframe><p class="map-credit">地図：<a href="https://www.openstreetmap.org/?mlat=${it.lat}&amp;mlon=${it.lng}#map=17/${it.lat}/${it.lng}" rel="noopener">© OpenStreetMap contributors</a>。${it.geoSource === "osm" ? "ピンの位置は OpenStreetMap のデータ（ODbL）をもとにした概略です。" : `ピンの位置は住所から<a href="https://msearch.gsi.go.jp/address-search/AddressSearch" rel="noopener">国土地理院の住所検索</a>で求めた概略です。`}</p>` : "";
  const attrs = (k) => `data-consult="${k}" data-portal="${portal}" data-item="${esc(it.id)}"`;
  return `<h2>場所を調べる・AIに相談する</h2><div class="place" data-consult-scope>${embed}${g ? `<p><a class="button ghost" href="${esc(g)}" target="_blank" rel="noopener" ${attrs("gmaps")}>Googleマップで開く</a></p>` : ""}<ul class="ai">${AI_SERVICES.map(([k, label, url]) => `<li><a href="${esc(url(prompt))}" target="_blank" rel="noopener" ${attrs(k)} data-prompt="${esc(prompt)}">${label}</a></li>`).join("")}</ul><p class="consult-note" role="status" aria-live="polite" data-consult-note></p><details class="prompt"><summary>送る質問文を見る</summary><p>${esc(prompt)}</p></details><script src="/assets/consult.js" defer></script></div>`;
}

function sourcesHtml(confirmation) {
  return `<h2>出典と確認日</h2><p class="sources">確認日：${confirmation.confirmedDate}</p><ul class="sources">${confirmation.sources.map((s) => `<li><a href="${esc(s)}" rel="noopener">${esc(host(s))} の掲載ページ</a></li>`).join("")}</ul>`;
}

function related(code, self) {
  const m = muni.get(code);
  const l = muniLinks.get(code);
  if (!m || !l) return "";
  const groups = [["festival", "祭り", (i) => `/matsuri/festivals/${i.id}/`], ["onsen", "日帰り温泉", (i) => detailPath("onsen", i)], ["michi-no-eki", "道の駅", (i) => (i.address ? detailPath("michi-no-eki", i) : i.officialUrl)], ["shachuhaku", "車中泊スポット", (i) => detailPath("shachuhaku", i)]];
  const html = groups.map(([key, label, href]) => {
    const items = l[key].filter((i) => !(key === self.portal && i.id === self.id));
    return items.length ? `<h2>${esc(m.name)}の${label}</h2><ul class="links">${items.map((i) => `<li><a href="${esc(href(i))}">${esc(i.name)}</a></li>`).join("")}</ul>` : "";
  }).join("");
  return hasMuniPage(code) && self.portal !== "municipality" ? `${html}<p><a class="button ghost" href="${muniPath(m)}">${esc(m.name)}のページを見る</a></p>` : html;
}

function buildFacilityPortal(portal) {
  const cfg = PORTALS[portal];
  const { items } = data[portal];
  const counts = new Map(prefNames.map((p) => [p, items.filter((i) => i.prefecture === p).length]));
  const detailed = items.filter((i) => hasDetail(portal, i));
  const latest = items.map((i) => i.confirmation.confirmedDate).sort().pop();
  const summary = `${items.length}${cfg.unit}を掲載（確認日 ${latest}）。`;
  const top = [["VIGOR LAB", "/"], [cfg.name, `/${portal}/`]];

  const note = portal === "shachuhaku"
    ? `<p class="note">道の駅は、運転の途中の仮眠はできますが、駐車場など公共の場所での宿泊利用は基本的に遠慮するよう案内されています。宿泊用の区画を設けている駅もあります。<br>出典：<a href="https://www.mlit.go.jp/road/soudan/soudan_03_04.html" rel="noopener">国土交通省 道の相談室</a></p>`
    : "";
  const listBody = portal === "michi-no-eki"
    ? areas(portal, counts, (p) => `/${portal}/prefectures/${prefSlug.get(p)}/`)
    : `<ul class="list">${items.map((i) => rowHtml(portal, i)).join("")}</ul><h2>都道府県から探す</h2>${areas(portal, counts, (p) => `/${portal}/prefectures/${prefSlug.get(p)}/`)}`;
  out(`${portal}/index.html`, page(portal, {
    url: `/${portal}/`, title: `${cfg.title}｜VIGOR LAB`, description: `${cfg.lead}${summary}`, h1: cfg.title, lead: cfg.lead, crumbs: top,
    body: `${portal === "michi-no-eki" ? `<p class="count">${summary}うち住所・設備まで確認できるのは${detailed.length}駅です。</p>` : ""}${note}${listBody}`,
    search: portal !== "michi-no-eki", tool: portal !== "michi-no-eki" ? searchBox(summary) : ""
  }));

  for (const pref of prefNames) {
    const list = items.filter((i) => i.prefecture === pref).sort((a, b) => Number(hasDetail(portal, b)) - Number(hasDetail(portal, a)));
    if (!list.length) continue;
    const url = `/${portal}/prefectures/${prefSlug.get(pref)}/`;
    out(`${url.slice(1)}index.html`, page(portal, {
      url, title: `${pref}の${cfg.name}一覧｜VIGOR LAB`, description: `${pref}の${cfg.name}${list.length}${cfg.unit}の一覧。確認日${latest}。`,
      h1: `${pref}の${cfg.name}`, lead: `${list.length}${cfg.unit}を掲載しています。`, crumbs: [...top, [pref, url]],
      body: `${note}${mapHtml(pref, portal)}<ul class="list">${list.map((i) => rowHtml(portal, i)).join("")}</ul>`, search: true, tool: searchBox(`${list.length}${cfg.unit}`)
    }));
  }

  for (const it of detailed) {
    const url = detailPath(portal, it);
    const m = muni.get(it.municipalityCode);
    const rows = DETAIL_LABELS.filter(([k]) => it[k] !== undefined || PORTALS[portal].facts.some((f) => f[0] === k) || k === "address");
    const entity = {
      "@type": cfg.type, name: it.name, url: ORIGIN + url,
      address: { "@type": "PostalAddress", addressCountry: "JP", addressRegion: it.prefecture, addressLocality: m ? m.name : it.city, ...(it.address ? { streetAddress: it.address } : {}), ...(it.postalCode ? { postalCode: it.postalCode } : {}) },
      ...(it.tel ? { telephone: it.tel } : {}),
      ...(it.officialUrl ? { sameAs: it.officialUrl } : {}),
      additionalProperty: DETAIL_LABELS.filter(([k]) => !["address", "tel"].includes(k) && it[k]).map(([k, l]) => ({ "@type": "PropertyValue", name: l, value: it[k] }))
    };
    const summaryText = [it.hours && `営業時間は${it.hours}`, it.fee && `料金は${it.fee}`, it.address && `住所は${it.address}`].filter(Boolean).join("。");
    out(`${url.slice(1)}index.html`, page(portal, {
      url, title: `${it.name}の${portal === "michi-no-eki" ? "住所・駐車場・設備" : "料金・利用時間"}｜VIGOR LAB`,
      description: `${it.prefecture}の${it.name}。${summaryText}。確認日${it.confirmation.confirmedDate}。`.slice(0, 200),
      h1: it.name, lead: `${it.prefecture}${it.city || ""}の${cfg.name}`, crumbs: [...top, [it.prefecture, `/${portal}/prefectures/${it.prefSlug}/`], [it.name, url]],
      entity, confirmation: it.confirmation,
      body: `<dl class="sheet">${rows.map(([k, l]) => `<div><dt>${l}</dt><dd>${k === "tel" && it.tel ? `<a href="tel:${esc(it.tel.replace(/[^0-9+]/g, ""))}">${esc(it.tel)}</a>` : lines(it[k])}</dd></div>`).join("")}</dl>${it.officialUrl ? `<p><a class="button" href="${esc(it.officialUrl)}" rel="noopener">公式ページを開く</a></p>` : ""}${it.otherSites && it.otherSites.length ? `<h2>ほかのサイトの施設ページ</h2><ul class="links">${it.otherSites.map((o) => `<li><a href="${esc(o.url)}" rel="noopener">${esc(o.label)}</a></li>`).join("")}</ul>` : ""}${placeHtml(portal, it)}${it.feeNote ? `<p class="note">${esc(it.feeNote)}</p>` : ""}${it.features && it.features.length ? `<h2>設備</h2><ul class="tags">${it.features.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}${sourcesHtml(it.confirmation)}${relatedFacility(portal, it)}`
    }));
  }
  return { items, detailed };
}

function buildMunicipality() {
  const portal = "municipality";
  const cfg = PORTALS[portal];
  const { items, meta } = data[portal];
  const counts = new Map(prefNames.map((p) => [p, items.filter((i) => i.prefecture === p).length]));
  const top = [["VIGOR LAB", "/"], [cfg.name, "/municipality/"]];
  const linked = items.filter((m) => muniLinks.has(m.id));
  const paged = items.filter((m) => hasMuniPage(m.id));
  out("municipality/index.html", page(portal, {
    url: "/municipality/", title: `${cfg.title}｜VIGOR LAB`, description: `${cfg.lead}全国${items.length}市区町村。`, h1: cfg.title, lead: cfg.lead, crumbs: top,
    body: `<p class="count">全国${items.length}市区町村。うち${linked.length}市区町村に掲載情報があります。</p>${areas(portal, counts, (p) => `/municipality/${prefSlug.get(p)}/`)}`
  }));
  const countText = (m) => {
    const l = muniLinks.get(m.id);
    if (!l) return "";
    return [["festival", "祭り"], ["onsen", "温泉"], ["michi-no-eki", "道の駅"], ["shachuhaku", "車中泊"]].filter(([k]) => l[k].length).map(([k, n]) => `${n}${l[k].length}`).join("　");
  };
  for (const pref of prefNames) {
    const list = items.filter((m) => m.prefecture === pref);
    const url = `/municipality/${prefSlug.get(pref)}/`;
    const population = meta.prefecturePopulation[pref];
    out(`${url.slice(1)}index.html`, page(portal, {
      url, title: `${pref}の市区町村一覧と祭り・道の駅・温泉｜VIGOR LAB`, description: `${pref}の${list.length}市区町村。人口${population.toLocaleString("ja-JP")}人（${meta.populationNote}）。`,
      h1: `${pref}の市区町村`, lead: `${list.length}市区町村。人口 ${population.toLocaleString("ja-JP")}人（${meta.populationNote}）`, crumbs: [...top, [pref, url]],
      confirmation: { confirmedDate: list[0].confirmation.confirmedDate, sources: [...list[0].confirmation.sources, meta.populationSource] },
      body: `${mapHtml(pref, "municipality")}<ul class="list">${list.map((m) => `<li class="row" data-text="${esc(m.name + " " + m.kana)}"><h3>${hasMuniPage(m.id) ? `<a href="${muniPath(m)}">${esc(m.name)}</a>` : esc(m.name)}</h3><div class="where">${esc(m.kana)}${countText(m) ? `　｜　${countText(m)}` : ""}</div></li>`).join("")}</ul>${sourcesHtml({ confirmedDate: list[0].confirmation.confirmedDate, sources: [...list[0].confirmation.sources, meta.populationSource] })}`,
      search: true, tool: searchBox(`${list.length}市区町村`)
    }));
  }
  for (const m of paged) {
    const url = muniPath(m);
    out(`${url.slice(1)}index.html`, page(portal, {
      url, title: `${m.name}（${m.prefecture}）の祭り・道の駅・温泉｜VIGOR LAB`, description: `${m.prefecture}${m.name}の掲載情報：${countText(m)}。`,
      h1: `${m.name}`, lead: `${m.prefecture}の${m.name}。${countText(m)}`, crumbs: [...top, [m.prefecture, `/municipality/${m.prefSlug}/`], [m.name, url]],
      entity: { "@type": "AdministrativeArea", name: m.name, identifier: m.id, containedInPlace: { "@type": "AdministrativeArea", name: m.prefecture } },
      confirmation: m.confirmation,
      body: `${related(m.id, { portal, id: m.id })}${MUNI_GEO[m.id] ? mapHtml(m.prefecture, "municipality", { center: MUNI_GEO[m.id], radius: 30, label: m.name }) : ""}<h2>基本情報</h2><dl class="sheet"><div><dt>団体コード</dt><dd>${m.id}</dd></div><div><dt>よみ</dt><dd>${esc(m.kana)}</dd></div>${typeof m.population === "number" ? `<div><dt>人口</dt><dd>${m.population.toLocaleString("ja-JP")}人（${esc(meta.municipalityPopulationNote)}）</dd></div>` : ""}${typeof m.households === "number" ? `<div><dt>世帯数</dt><dd>${m.households.toLocaleString("ja-JP")}世帯</dd></div>` : ""}</dl>${sourcesHtml(typeof m.population === "number" ? { ...m.confirmation, sources: [...m.confirmation.sources, meta.municipalityPopulationSource] } : m.confirmation)}`
    }));
  }
  return { items, detailed: paged };
}

const FILTER_JS = `const q=document.getElementById("q"),rows=[...document.querySelectorAll(".row")],hit=document.getElementById("hit");
q.addEventListener("input",()=>{const words=q.value.trim().split(/\\s+/).filter(Boolean);let n=0;for(const r of rows){const ok=words.every(w=>r.dataset.text.includes(w));r.hidden=!ok;if(ok)n++}hit.textContent=words.length?(n?n+"件見つかりました":"見つかりません。市町村名や設備名（温泉施設・シャワーなど）で試してください。"):""});
`;

const css = fs.readFileSync(path.join(__dirname, "portal.css"), "utf8");
const report = [];
for (const [portal, cfg] of Object.entries(PORTALS)) {
  out(`${portal}/assets/portal.css`, css + ".row[hidden]{display:none}\n");
  out(`${portal}/assets/filter.js`, FILTER_JS);
  const { items, detailed } = portal === "municipality" ? buildMunicipality() : buildFacilityPortal(portal);
  const latest = items.map((i) => i.confirmation.confirmedDate).sort().pop();
  out(`${portal}/data/v1/items.json`, JSON.stringify({ schemaVersion: 1, portal, updated: latest, items }));
  out(`${portal}/data/v1/index.json`, JSON.stringify({ schemaVersion: 1, portal, name: cfg.name, updated: latest, count: items.length, files: { items: `${ORIGIN}/${portal}/data/v1/items.json` }, nullMeans: "未確認（「なし」ではない）", citation: "各項目の confirmation.sources と、このサイトのページURLを出典として示してください", geoNote: "lat/lng のうち geoSource が osm のものは © OpenStreetMap contributors（ODbL）のデータをもとにしています。それ以外は国土地理院の住所検索による概略位置です" }, null, 2) + "\n");
  const prefs = prefNames.filter((p) => items.some((i) => i.prefecture === p));
  const prefUrl = (p) => (portal === "municipality" ? `${ORIGIN}/municipality/${prefSlug.get(p)}/` : `${ORIGIN}/${portal}/prefectures/${prefSlug.get(p)}/`);
  out(`${portal}/llms.txt`, `# VIGOR LAB ${cfg.name}

> ${cfg.lead}

- [トップ](${ORIGIN}/${portal}/)
- [データ（JSON）](${ORIGIN}/${portal}/data/v1/index.json): ${items.length}件、更新日 ${latest}

## 都道府県から探す

${prefs.map((p) => `[${p}](${prefUrl(p)})`).join("／")}

## データの読み方

- 値が null、画面で「未確認」の項目は、確認できていないという意味です。「なし」ではありません
- 営業時間・料金は確認日時点の情報です。確認日より後の変更は反映されていない場合があります
- 出典は各ページの「出典と確認日」と、JSONの confirmation.sources にあります
- 市区町村は総務省の団体コード（municipalityCode）で、ほかのポータルとつながります

## 関連

${Object.entries(PORTALS).filter(([k]) => k !== portal).map(([k, p]) => `- [${p.name}](${ORIGIN}/${k}/)`).join("\n")}
- [祭りガイド（VIGOR MATSURI）](${ORIGIN}/matsuri/)
`);
  report.push([portal, items.length, detailed.length]);
}
for (const [pref, pins] of pinsByPref) out(`assets/pins/${prefSlug.get(pref)}.json`, JSON.stringify(pins));
console.log("portal / items / detail pages");
report.forEach((r) => console.log(r.join(" / ")));
console.log("festivals linked to municipalities:", festivals.length, "files:", written.size);
console.log("festival pages with nearby block updated:", injectFestivalNearby());
