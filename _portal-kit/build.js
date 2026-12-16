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
  station: {
    name: "駅", type: "TrainStation", unit: "駅",
    title: "駅周辺の祭り・道の駅・温泉・車中泊",
    lead: "駅を起点に、近くの祭り・温泉・道の駅・車中泊スポットを距離つきでまとめています。位置が確定しているものだけを載せています（距離は直線距離）。",
    facts: []
  },
  municipality: {
    name: "市町村", type: "AdministrativeArea", unit: "市区町村",
    title: "市区町村から祭り・温泉・道の駅を探す",
    lead: "全国の市区町村を入口に、その地域の祭り、日帰り温泉、道の駅、車中泊スポットをまとめてたどれます。",
    facts: []
  }
};
// ポータル名（Founder決定 2026-12-15）。英語名＋日本語の軽い説明で統一。URLは変えない。
// 未実装: VIGOR GOURMET（グルメ）。実装時にこの名前を使う（_portal-kit/naming.md）
const BRANDS = {
  matsuri: { en: "VIGOR MATSURI", ja: "祭り", short: "MATSURI" },
  onsen: { en: "VIGOR ONSEN", ja: "温泉", short: "ONSEN" },
  "michi-no-eki": { en: "VIGOR MICHINOEKI", ja: "道の駅", short: "MICHINOEKI" },
  station: { en: "VIGOR STATION", ja: "駅", short: "STATION" },
  shachuhaku: { en: "VIGOR RV", ja: "車中泊", short: "RV" },
  municipality: { en: "VIGOR TOWN", ja: "市町村", short: "TOWN" }
};
const brandLabel = (k) => `${BRANDS[k].en}｜${BRANDS[k].ja}`;
const DETAIL_LABELS = [["address", "住所"], ["tel", "電話"], ["hours", "営業時間"], ["closed", "定休日"], ["fee", "料金"], ["checkIn", "受付時間"], ["checkOut", "出発時間"], ["capacity", "区画・台数"], ["access", "アクセス"], ["parking", "駐車場"]];
const REGIONS = [["北海道", ["北海道"]], ["東北", ["青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県"]], ["関東", ["茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県"]], ["中部", ["新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県"]], ["近畿", ["三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県"]], ["中国", ["鳥取県", "島根県", "岡山県", "広島県", "山口県"]], ["四国", ["徳島県", "香川県", "愛媛県", "高知県"]], ["九州・沖縄", ["福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"]]];

// 公的データの出典表示（公共データ利用規約 PDL1.0 の条件）
const gov = (label, url) => `<a href="${url}" rel="noopener">${label}</a>`;
const SOUMU = gov("「全国地方公共団体コード」（総務省）", "https://www.soumu.go.jp/denshijiti/code.html");
const ATTRIBUTION = {
  onsen: `各施設の公式ページで確認した内容を掲載しています。市区町村は${SOUMU}を加工して作成しています。`,
  "michi-no-eki": `${gov("「道の駅」一覧（国土交通省）", "https://www.mlit.go.jp/road/Michi-no-Eki/list.html")}を加工して作成。住所などの詳細は、関東・甲信は${gov("関東「道の駅」公式ホームページ", "https://www.kanto-michinoeki.jp/")}、そのほかは各駅の公式ページで確認し、出典を各ページに掲載しています。市区町村は${SOUMU}を加工して作成しています。`,
  shachuhaku: `各施設の公式ページで確認した内容を掲載しています。市区町村は${SOUMU}を加工して作成しています。`,
  station: `${gov("国土数値情報（駅別乗降客数データ）（国土交通省）", "https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-S12-2024.html")}を加工して作成（CC BY 4.0）。市区町村は${SOUMU}を加工して作成しています。地図と駅名の読みは © OpenStreetMap contributors（ODbL）。`,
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
  const photo = (F.constantInfo && F.constantInfo.commonsPhoto) || null;
  if (hit) festivals.push({ id: slug, name: F.name, municipalityCode: hit.id, season: F.constantInfo.schedulePattern, lat: typeof mr.lat === "number" ? mr.lat : undefined, lng: typeof mr.lng === "number" ? mr.lng : undefined, photo });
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
  return NEAR.nearbyHtml(portal, it.id, groups) + (self && self.exact ? nearestStationsHtml(portal, it.id, self.pos) : "") + btn;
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

// ---- 駅ページ（関東パイロット）----
const ST = require("./stations");
const stationData = data.station;
const JST_TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
{
  const sel = ST.selectStations(entities, stationData.items);
  if (sel.added.length) {
    for (const x of sel.added) {
      stationData.items.push({ id: x.id, name: x.name, prefecture: x.pref, prefSlug: prefSlug.get(x.pref), city: x.city, municipalityCode: x.municipalityCode, lat: x.lat, lng: x.lng, lines: x.lines, maxPassengers: x.maxPassengers, geoSource: "mlit-ksj", confirmation: { confirmedDate: JST_TODAY, sources: [sel.meta.sourceUrl] } });
    }
    stationData.meta = { source: sel.meta.source, license: sel.meta.license, passengersYear: sel.meta.passengersYear, selection: `関東1都6県。乗降客数${ST.MIN_PASSENGERS}人/日以上、半径内の座標確定の施設・祭りが${ST.MIN_ITEMS}件以上。上限${ST.PILOT_LIMIT}駅（パイロット）、1都県${ST.PER_PREF_CAP}駅まで` };
    const dumpJ = (v) => JSON.stringify(v);
    fs.writeFileSync(path.join(ROOT, "station/data/items.json"), `{\n"meta": ${dumpJ(stationData.meta)},\n"items": [\n${stationData.items.map(dumpJ).join(",\n")}\n]\n}\n`);
    console.log(`station: 新規に公開する駅 ${sel.added.length}（条件を満たす候補 ${sel.eligible}）`);
  }
}
const stations = stationData.items;
const stationPath = (st) => `/station/spots/${st.id}/`;
const kmLabel = (km) => `約${km < 10 ? km.toFixed(1) : Math.round(km)}km`;
const stationLinks = (portal, itemId, list) => `<ul class="links nearby">${list.map(({ s: st, km }) => `<li><a href="${stationPath(st)}" data-nearby="station" data-portal="${portal}" data-item="${esc(itemId)}" data-target="${st.id}">${esc(st.name)}駅<span class="km">${kmLabel(km)}</span></a></li>`).join("")}</ul>`;
// 施設・祭りから、最寄りの公開駅（座標が確定しているものだけ。直線距離）
function nearestStationsHtml(portal, itemId, pos) {
  const list = ST.nearestStations(stations, pos);
  return list.length ? `<h2>最寄りの駅（直線距離）</h2>${stationLinks(portal, itemId, list)}` : "";
}
const stationFinderRow = (st) => ({ n: st.name, k: stationReadings[st.id] || undefined, p: st.prefecture, c: st.city, u: stationPath(st), l: [...new Set(st.lines.map((l) => `${l.operator} ${l.line}`))], a: st.maxPassengers, pi: prefNames.indexOf(st.prefecture), s: [...new Set(st.lines.filter((l) => l.passengers).map((l) => `${l.operator} ${l.line}`))].slice(0, 2).join("・") });
function stationRowHtml(st) {
  const lines = st.lines.filter((l) => l.passengers).slice(0, 2).map((l) => `${l.operator} ${l.line}`).join("・");
  return `<li class="row" data-text="${esc([st.name, st.prefecture, st.city, ...st.lines.map((l) => l.operator + l.line)].join(" "))}"><h3><a href="${stationPath(st)}">${esc(st.name)}駅</a></h3><div class="where">${esc(st.prefecture)} ${esc(st.city)}${lines ? `　｜　${esc(lines)}` : ""}</div></li>`;
}
function buildStations() {
  const cfg = PORTALS.station;
  const items = stations;
  const top = [["VIGOR LAB", "/"], [cfg.name, "/station/"]];
  const latest = items.map((i) => i.confirmation.confirmedDate).sort().pop() || JST_TODAY;
  const meta = stationData.meta || {};
  const counts = new Map(prefNames.map((p) => [p, items.filter((i) => i.prefecture === p).length]));
  const summary = `${items.length}駅を掲載（確認日 ${latest}）。現在は関東1都6県の主要駅から始めています。`;
  out("station/index.html", page("station", {
    url: "/station/", title: `${cfg.title}｜VIGOR LAB`, description: `${cfg.lead}${summary}`, h1: cfg.title, lead: cfg.lead, crumbs: top,
    body: `${finderSlot}<p class="count" data-finder-hide>${summary}</p><ul class="list" data-finder-hide>${items.map(stationRowHtml).join("")}</ul><h2>都道府県から探す</h2>${areas("station", counts, (p) => `/station/prefectures/${prefSlug.get(p)}/`)}${sourcesHtml({ confirmedDate: latest, sources: [meta.sourceUrl || "https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-S12-2024.html"] })}`,
    finder: true, tool: finderBox("station", items.map(stationFinderRow), { facetKey: "l" })
  }));
  for (const pref of prefNames) {
    const list = items.filter((i) => i.prefecture === pref);
    if (!list.length) continue;
    const url = `/station/prefectures/${prefSlug.get(pref)}/`;
    out(`${url.slice(1)}index.html`, page("station", {
      url, title: `${pref}の駅周辺の祭り・道の駅・温泉｜VIGOR LAB`, description: `${pref}の${list.length}駅。駅から近い祭り・温泉・道の駅・車中泊スポットを距離つきで掲載。確認日${latest}。`,
      h1: `${pref}の駅`, lead: `${list.length}駅を掲載しています。`, crumbs: [...top, [pref, url]],
      body: `${finderSlot}<ul class="list" data-finder-hide>${list.map(stationRowHtml).join("")}</ul>`, finder: true, tool: finderBox("station", list.map(stationFinderRow), { facetKey: "l", scope: { slug: prefSlug.get(pref) } })
    }));
  }
  for (const st of items) {
    const near = ST.nearbyOf(entities, st);
    const counts4 = Object.fromEntries(near.map((g) => [g.block.type, g.total]));
    const url = stationPath(st);
    const m = muni.get(st.municipalityCode);
    const mLink = m && hasMuniPage(m.id) ? `<a href="${muniPath(m)}" data-nearby="municipality" data-portal="station" data-item="${st.id}" data-target="${m.id}">${esc(m.name)}</a>` : esc(st.city);
    const blocks = near.map((g) => `<h2>${esc(g.block.title)}<small class="blk">半径${g.block.radiusKm}km・${g.total}件</small></h2><ul class="links nearby">${g.items.map((e) => `<li><a href="${esc(e.url)}" data-nearby="${e.type}" data-portal="station" data-item="${st.id}" data-target="${esc(e.id)}">${esc(e.name)}<span class="km">${kmLabel(e.km)}</span></a></li>`).join("")}</ul>`).join("");
    const around = stations.filter((o) => o.id !== st.id).map((o) => ({ s: o, km: ST.hav([st.lat, st.lng], [o.lat, o.lng]) })).filter((x) => x.km <= 6).sort((a, b) => a.km - b.km).slice(0, 5);
    const lineRows = st.lines.filter((l) => l.passengers).map((l) => `<div><dt>${esc(l.operator)}</dt><dd>${esc(l.line)}：1日 ${l.passengers.toLocaleString("ja-JP")}人（${esc((stationData.meta || {}).passengersYear || "")}）</dd></div>`).join("");
    const lineNames = [...new Set(st.lines.map((l) => `${l.operator} ${l.line}`))].slice(0, 4).join("・");
    const pins = entities.filter((e) => e.exact && ["festival", "onsen", "michi-no-eki", "shachuhaku"].includes(e.type) && ST.hav([st.lat, st.lng], e.pos) <= 20).map((e) => ({ t: e.type, i: e.id, n: e.name, u: e.url, lat: e.pos[0], lng: e.pos[1] }));
    out(`assets/pins/station-${st.id}.json`, JSON.stringify(pins));
    const total = near.reduce((n, g) => n + g.total, 0);
    const label = (t, u) => (counts4[t] ? `${u}${counts4[t]}` : "");
    out(`${url.slice(1)}index.html`, page("station", {
      url, title: `${st.name}駅（${st.city}）周辺の祭り・道の駅・温泉・車中泊｜VIGOR LAB`,
      description: `${st.prefecture}${st.city}の${st.name}駅から近い、${[label("festival", "祭り"), label("onsen", "温泉"), label("michi-no-eki", "道の駅"), label("shachuhaku", "車中泊")].filter(Boolean).map((x) => x + "件").join("・")}（直線距離）。確認日${st.confirmation.confirmedDate}。`.slice(0, 200),
      h1: `${st.name}駅`, lead: `${st.prefecture}${st.city}の駅（${lineNames}）。半径内の座標が確定している祭り・温泉・道の駅・車中泊スポットを、直線距離でまとめています。`,
      crumbs: [...top, [st.prefecture, `/station/prefectures/${prefSlug.get(st.prefecture)}/`], [`${st.name}駅`, url]],
      entity: { "@type": "TrainStation", name: `${st.name}駅`, geo: { "@type": "GeoCoordinates", latitude: st.lat, longitude: st.lng }, address: { "@type": "PostalAddress", addressCountry: "JP", addressRegion: st.prefecture, addressLocality: st.city }, url: ORIGIN + url },
      confirmation: st.confirmation,
      body: `<span hidden data-station-view data-id="${st.id}" data-name="${esc(st.name)}" data-pref="${esc(st.prefecture)}"></span>`
        + `<dl class="sheet"><div><dt>所在地</dt><dd>${esc(st.prefecture)} ${mLink}</dd></div>${lineRows}</dl>`
        + `<h2>地図</h2><div class="geo-map" data-pins="/assets/pins/station-${st.id}.json" data-portal="station" data-center="${st.lat},${st.lng}" data-radius-km="20" data-center-label="${esc(st.name)}駅" data-center-exact="1" data-zoom="11"><p class="geo-map-note">地図は画面を下にスクロールすると読み込まれます。</p></div><script src="/assets/maps.js" defer></script>`
        + `${blocks}<p class="note">距離は駅からの直線距離で、徒歩・バス・車の所要時間ではありません。位置が確定していない施設・祭りは載せていません。</p>`
        + (around.length ? `<h2>近くの駅</h2>${stationLinks("station", st.id, around)}` : "")
        + `${sourcesHtml(st.confirmation)}<script src="/assets/consult.js" defer></script>`
    }));
  }
  return { items, detailed: items };
}

// 祭り詳細ページ（静的HTML）に Wikimedia Commons の写真を書き込む。写真が無いページは何も書かない（マーカーで冪等）
function injectFestivalPhotos() {
  let n = 0;
  for (const f of festivals) {
    const file = path.join(ROOT, "matsuri", "festivals", f.id, "index.html");
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, "utf8");
    const block = f.photo && f.photo.thumb ? `<!--photo:start--><section class="commons-photo" aria-label="写真">${photoFigure(f.photo, f.name, "photo")}</section><!--photo:end-->` : "<!--photo:start--><!--photo:end-->";
    let next;
    if (html.includes("<!--photo:start-->")) next = html.replace(/<!--photo:start-->[\s\S]*?<!--photo:end-->/, () => block);
    else {
      const at = html.indexOf('<section class="info-section" id="related-festivals-section"');
      const near = html.indexOf("<!--nearby:start-->");
      const pos = near >= 0 ? near : at;
      if (pos < 0 || !(f.photo && f.photo.thumb)) continue;
      next = html.slice(0, pos) + block + html.slice(pos);
    }
    if (next !== html) { fs.writeFileSync(file, next); n++; }
  }
  return n;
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
    const stList = self && self.exact ? ST.nearestStations(stations, self.pos) : [];
    const stBlock = stList.length ? `<h3 class="nearby-subhead">最寄りの駅（直線距離）</h3><ul class="nearby-list nearby">${stList.map(({ s: st, km }) => `<li><a href="${stationPath(st)}" data-nearby="station" data-portal="matsuri" data-item="${esc(f.id)}" data-target="${st.id}">${esc(st.name)}駅<span class="km">${kmLabel(km)}</span></a></li>`).join("")}</ul>` : "";
    const block = inner || stBlock || muniLink ? `<!--nearby:start--><section class="info-section nearby-section" id="nearby-section" aria-labelledby="nearby-heading"><h2 id="nearby-heading">この祭りの近くで</h2>${inner}${stBlock}${muniLink}<script src="/assets/consult.js" defer></script></section><!--nearby:end-->` : "<!--nearby:start--><!--nearby:end-->";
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

function page(portal, { url, title, description, h1, lead, crumbs, body, entity, confirmation, search, tool = "", finder = false }) {
  const graph = [
    {
      "@type": "WebPage", "@id": ORIGIN + url, url: ORIGIN + url, name: h1, inLanguage: "ja",
      ...(confirmation ? { lastReviewed: confirmation.confirmedDate, dateModified: confirmation.confirmedDate, citation: confirmation.sources } : {}),
      ...(entity ? { mainEntity: entity } : {})
    },
    { "@type": "BreadcrumbList", itemListElement: crumbs.map(([name, u], i) => ({ "@type": "ListItem", position: i + 1, name, item: ORIGIN + u })) }
  ];
  const navItem = (k) => `<a class="nav" href="/${k}/"${k === portal ? ' aria-current="page"' : ""} aria-label="${esc(brandLabel(k))}"><span class="nav-en">${BRANDS[k].short}</span><span class="nav-ja">${BRANDS[k].ja}</span></a>`;
  const nav = Object.keys(PORTALS).filter((k) => k !== "station" || stationData.items.length > 0).map(navItem).join("") + navItem("matsuri").replace(/ aria-current="page"/, "");
  // titleは日本語のキーワードを残し、末尾のサイト名だけ「VIGOR ◯◯」にする
  title = title.replace(/[｜|]\s*VIGOR LAB$/, `｜${BRANDS[portal].en}`);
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
<header class="bar"><div class="wrap"><a class="brand" href="/${portal}/">${BRANDS[portal].en}<span class="brand-ja">｜${BRANDS[portal].ja}</span></a><nav>${nav}</nav></div></header>
<div class="hero"><div class="wrap"><p class="crumb">${crumbs.map(([n, u], i) => (i === crumbs.length - 1 ? esc(n) : `<a href="${u}">${esc(n)}</a>`)).join('<span aria-hidden="true">›</span>')}</p><h1>${esc(h1)}</h1><p class="lead">${esc(lead)}</p>${tool}</div></div>
<main class="wrap">
${body}
</main>
<footer><div class="wrap">掲載内容は確認日時点の情報です。お出かけの前に公式の発表をご確認ください。確認できていない項目は「未確認」と表示し、推測では埋めません。<br>${ATTRIBUTION[portal]}</div></footer>
${search ? `<script src="/${portal}/assets/filter.js" defer></script>` : ""}${finder ? `<script src="/assets/finder.js?v=${FINDER_VERSION}" defer></script>` : ""}
</body>
</html>
`;
}

// Wikimedia Commons の写真（自由ライセンス）。表示サイズに合わせたサムネイルを遅延読み込みし、撮影者・ライセンス・出典リンクを表記する
const photoThumb = (p, w) => (/\/\d+px-/.test(p.thumb) ? p.thumb.replace(/\/\d+px-/, `/${w}px-`) : p.thumb);
const photoCredit = (p) => `写真：${p.page ? `<a href="${esc(p.page)}" rel="noopener">${esc(p.artist)}</a>` : esc(p.artist)}／${p.licenseUrl ? `<a href="${esc(p.licenseUrl)}" rel="noopener">${esc(p.license)}</a>` : esc(p.license)}（<a href="${esc(p.page || "https://commons.wikimedia.org/")}" rel="noopener">Wikimedia Commons</a>）`;
function photoFigure(p, alt, cls = "photo") {
  if (!p || !p.thumb) return "";
  const w = 960, h = p.width && p.height ? Math.round((w * p.height) / p.width) : 640;
  return `<figure class="${cls}"><img src="${esc(photoThumb(p, 960))}" srcset="${esc(photoThumb(p, 500))} 500w, ${esc(photoThumb(p, 960))} 960w" sizes="(min-width: 800px) 720px, 100vw" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async"><figcaption>${photoCredit(p)}</figcaption></figure>`;
}
const photoLd = (p) => (p && p.thumb ? { "@type": "ImageObject", contentUrl: photoThumb(p, 960), creator: { "@type": "Person", name: p.artist }, license: p.licenseUrl || undefined, acquireLicensePage: p.page || undefined, creditText: `${p.artist} / ${p.license} / Wikimedia Commons` } : undefined);

const facilityFinderRow = (portal, i) => {
      const href = hasDetail(portal, i) ? detailPath(portal, i) : i.officialUrl;
      return { n: i.name, k: i.kana || undefined, p: i.prefecture, c: i.city || "", u: href || `/${portal}/prefectures/${prefSlug.get(i.prefecture)}/`, e: href && href.startsWith("http") ? 1 : undefined, d: hasDetail(portal, i) ? 1 : 0, x: [...(i.features || []), ...(i.facilities || [])].join(" ") || undefined, pi: prefNames.indexOf(i.prefecture) };
};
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
  const thumb = it.photo && it.photo.thumb ? `<img class="row-photo" src="${esc(photoThumb(it.photo, 330))}" srcset="${esc(photoThumb(it.photo, 330))} 1x, ${esc(photoThumb(it.photo, 500))} 2x" width="112" height="${Math.round((112 * (it.photo.height || 3)) / (it.photo.width || 4))}" alt="" loading="lazy" decoding="async">` : "";
  const credit = thumb ? `<p class="row-credit">${photoCredit(it.photo)}</p>` : "";
  return `<li class="row${thumb ? " has-photo" : ""}" data-text="${esc(text)}">${thumb}<h3><a href="${esc(href)}"${external ? ' rel="noopener"' : ""}>${esc(it.name)}</a></h3><div class="where">${esc(it.prefecture)} ${m && hasMuniPage(m.id) ? `<a href="${muniPath(m)}">${esc(it.city || m.name)}</a>` : esc(it.city || "")}${external ? "（公式ページへ）" : ""}</div>${facts}${tags}${credit}</li>`;
}

// 一覧トップの「探す」パネル（検索・絞り込み・並べ替え）。データは {portal}/data/finder.json に出し、ブラウザ側で絞り込む
const stationReadings = fs.existsSync(path.join(__dirname, "station-readings.json")) ? JSON.parse(fs.readFileSync(path.join(__dirname, "station-readings.json"), "utf8")) : {};
const FINDER_JS = fs.readFileSync(path.join(__dirname, "finder.js"), "utf8");
const FINDER_VERSION = require("crypto").createHash("sha1").update(FINDER_JS).digest("hex").slice(0, 8);
function finderBox(portal, rows, { facetKey, scope } = {}) {
  const sorted = JSON.stringify({ items: rows });
  const ver = require("crypto").createHash("sha1").update(sorted).digest("hex").slice(0, 8);
  const file = scope ? `${portal}/data/finder/${scope.slug}.json` : `${portal}/data/finder.json`;
  out(file, sorted);
  const prefCount = new Map();
  rows.forEach((r) => prefCount.set(r.p, (prefCount.get(r.p) || 0) + 1));
  const prefs = prefNames.filter((p) => prefCount.has(p)).map((p) => [p, prefCount.get(p)]);
  const cityCount = new Map();
  rows.forEach((r) => r.c && cityCount.set(r.c, (cityCount.get(r.c) || 0) + 1));
  const cities = [...cityCount].sort((a, b) => a[0].localeCompare(b[0], "ja"));
  let facet = "";
  if (facetKey) {
    const c = new Map();
    rows.forEach((r) => (r[facetKey] || []).forEach((l) => c.set(l, (c.get(l) || 0) + 1)));
    facet = ` data-facet='${esc(JSON.stringify([...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ja"))))}'`;
  }
  const ph = { station: "駅名・市町村・路線で探す", "michi-no-eki": "道の駅名・市町村・設備（温泉・シャワーなど）で探す", onsen: "施設名・市町村で探す", shachuhaku: "施設名・市町村・設備で探す", municipality: "市区町村名・読み（ひらがな・ローマ字）で探す" }[portal];
  return `<div class="finder"><div class="finder2" data-portal="${portal}" data-finder-src="/${file}?v=${ver}"${scope ? ` data-scoped="1" data-cities='${esc(JSON.stringify(cities))}'` : ` data-prefs='${esc(JSON.stringify(prefs))}'`}${facet}><input class="search" type="search" aria-label="名前で探す" placeholder="${ph}"></div></div>`;
}
const finderSlot = '<div id="finder-results-slot"></div>';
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
    : `<ul class="list" data-finder-hide>${items.map((i) => rowHtml(portal, i)).join("")}</ul><h2>都道府県から探す</h2>${areas(portal, counts, (p) => `/${portal}/prefectures/${prefSlug.get(p)}/`)}`;
  out(`${portal}/index.html`, page(portal, {
    url: `/${portal}/`, title: `${cfg.title}｜VIGOR LAB`, description: `${cfg.lead}${summary}`, h1: cfg.title, lead: cfg.lead, crumbs: top,
    body: `${finderSlot}${portal === "michi-no-eki" ? `<p class="count">${summary}うち住所・設備まで確認できるのは${detailed.length}駅です。</p>` : ""}${note}${listBody}`,
    finder: true,
    tool: finderBox(portal, items.map((i) => facilityFinderRow(portal, i)))
  }));

  for (const pref of prefNames) {
    const list = items.filter((i) => i.prefecture === pref).sort((a, b) => Number(hasDetail(portal, b)) - Number(hasDetail(portal, a)));
    if (!list.length) continue;
    const url = `/${portal}/prefectures/${prefSlug.get(pref)}/`;
    out(`${url.slice(1)}index.html`, page(portal, {
      url, title: `${pref}の${cfg.name}一覧｜VIGOR LAB`, description: `${pref}の${cfg.name}${list.length}${cfg.unit}の一覧。確認日${latest}。`,
      h1: `${pref}の${cfg.name}`, lead: `${list.length}${cfg.unit}を掲載しています。`, crumbs: [...top, [pref, url]],
      body: `${finderSlot}${note}${mapHtml(pref, portal)}<ul class="list" data-finder-hide>${list.map((i) => rowHtml(portal, i)).join("")}</ul>`, finder: true, tool: finderBox(portal, list.map((i) => facilityFinderRow(portal, i)), { scope: { slug: prefSlug.get(pref) } })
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
      ...(it.photo ? { image: photoLd(it.photo) } : {}),
      additionalProperty: DETAIL_LABELS.filter(([k]) => !["address", "tel"].includes(k) && it[k]).map(([k, l]) => ({ "@type": "PropertyValue", name: l, value: it[k] }))
    };
    const summaryText = [it.hours && `営業時間は${it.hours}`, it.fee && `料金は${it.fee}`, it.address && `住所は${it.address}`].filter(Boolean).join("。");
    out(`${url.slice(1)}index.html`, page(portal, {
      url, title: `${it.name}の${portal === "michi-no-eki" ? "住所・駐車場・設備" : "料金・利用時間"}｜VIGOR LAB`,
      description: `${it.prefecture}の${it.name}。${summaryText}。確認日${it.confirmation.confirmedDate}。`.slice(0, 200),
      h1: it.name, lead: `${it.prefecture}${it.city || ""}の${cfg.name}`, crumbs: [...top, [it.prefecture, `/${portal}/prefectures/${it.prefSlug}/`], [it.name, url]],
      entity, confirmation: it.confirmation,
      body: `${photoFigure(it.photo, it.name)}<dl class="sheet">${rows.map(([k, l]) => `<div><dt>${l}</dt><dd>${k === "tel" && it.tel ? `<a href="tel:${esc(it.tel.replace(/[^0-9+]/g, ""))}">${esc(it.tel)}</a>` : lines(it[k])}</dd></div>`).join("")}</dl>${it.officialUrl ? `<p><a class="button" href="${esc(it.officialUrl)}" rel="noopener">公式ページを開く</a></p>` : ""}${it.otherSites && it.otherSites.length ? `<h2>ほかのサイトの施設ページ</h2><ul class="links">${it.otherSites.map((o) => `<li><a href="${esc(o.url)}" rel="noopener">${esc(o.label)}</a></li>`).join("")}</ul>` : ""}${placeHtml(portal, it)}${it.feeNote ? `<p class="note">${esc(it.feeNote)}</p>` : ""}${it.features && it.features.length ? `<h2>設備</h2><ul class="tags">${it.features.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}${sourcesHtml(it.confirmation)}${relatedFacility(portal, it)}`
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
  const muniFinderRow = (m) => ({ n: m.name, k: m.kana, p: m.prefecture, c: "", u: hasMuniPage(m.id) ? muniPath(m) : `/municipality/${m.prefSlug}/`, d: muniLinks.has(m.id) ? 1 : 0, a: m.population || 0, pi: prefNames.indexOf(m.prefecture), s: [m.kana, countText(m)].filter(Boolean).join("　") });
  const countText = (m) => {
    const l = muniLinks.get(m.id);
    if (!l) return "";
    return [["festival", "祭り"], ["onsen", "温泉"], ["michi-no-eki", "道の駅"], ["shachuhaku", "車中泊"]].filter(([k]) => l[k].length).map(([k, n]) => `${n}${l[k].length}`).join("　");
  };
  out("municipality/index.html", page(portal, {
    url: "/municipality/", title: `${cfg.title}｜VIGOR LAB`, description: `${cfg.lead}全国${items.length}市区町村。`, h1: cfg.title, lead: cfg.lead, crumbs: top,
    finder: true,
    tool: finderBox("municipality", items.map(muniFinderRow)),
    body: `${finderSlot}<p class="count">全国${items.length}市区町村。うち${linked.length}市区町村に掲載情報があります。</p>${areas(portal, counts, (p) => `/municipality/${prefSlug.get(p)}/`)}`
  }));
  for (const pref of prefNames) {
    const list = items.filter((m) => m.prefecture === pref);
    const url = `/municipality/${prefSlug.get(pref)}/`;
    const population = meta.prefecturePopulation[pref];
    out(`${url.slice(1)}index.html`, page(portal, {
      url, title: `${pref}の市区町村一覧と祭り・道の駅・温泉｜VIGOR LAB`, description: `${pref}の${list.length}市区町村。人口${population.toLocaleString("ja-JP")}人（${meta.populationNote}）。`,
      h1: `${pref}の市区町村`, lead: `${list.length}市区町村。人口 ${population.toLocaleString("ja-JP")}人（${meta.populationNote}）`, crumbs: [...top, [pref, url]],
      confirmation: { confirmedDate: list[0].confirmation.confirmedDate, sources: [...list[0].confirmation.sources, meta.populationSource] },
      body: `${finderSlot}${mapHtml(pref, "municipality")}<ul class="list" data-finder-hide>${list.map((m) => `<li class="row" data-text="${esc(m.name + " " + m.kana)}"><h3>${hasMuniPage(m.id) ? `<a href="${muniPath(m)}">${esc(m.name)}</a>` : esc(m.name)}</h3><div class="where">${esc(m.kana)}${countText(m) ? `　｜　${countText(m)}` : ""}</div></li>`).join("")}</ul>${sourcesHtml({ confirmedDate: list[0].confirmation.confirmedDate, sources: [...list[0].confirmation.sources, meta.populationSource] })}`,
      finder: true, tool: finderBox("municipality", list.map(muniFinderRow), { scope: { slug: prefSlug.get(pref) } })
    }));
  }
  for (const m of paged) {
    const url = muniPath(m);
    out(`${url.slice(1)}index.html`, page(portal, {
      url, title: `${m.name}（${m.prefecture}）の祭り・道の駅・温泉｜VIGOR LAB`, description: `${m.prefecture}${m.name}の掲載情報：${countText(m)}。`,
      h1: `${m.name}`, lead: `${m.prefecture}の${m.name}。${countText(m)}`, crumbs: [...top, [m.prefecture, `/municipality/${m.prefSlug}/`], [m.name, url]],
      entity: { "@type": "AdministrativeArea", name: m.name, identifier: m.id, containedInPlace: { "@type": "AdministrativeArea", name: m.prefecture } },
      confirmation: m.confirmation,
      body: `${stations.filter((x) => x.municipalityCode === m.id).length ? `<h2>${esc(m.name)}の駅</h2><ul class="links nearby">${stations.filter((x) => x.municipalityCode === m.id).map((x) => `<li><a href="${stationPath(x)}" data-nearby="station" data-portal="municipality" data-item="${m.id}" data-target="${x.id}">${esc(x.name)}駅</a></li>`).join("")}</ul>` : ""}${related(m.id, { portal, id: m.id })}${MUNI_GEO[m.id] ? mapHtml(m.prefecture, "municipality", { center: MUNI_GEO[m.id], radius: 30, label: m.name }) : ""}<h2>基本情報</h2><dl class="sheet"><div><dt>団体コード</dt><dd>${m.id}</dd></div><div><dt>よみ</dt><dd>${esc(m.kana)}</dd></div>${typeof m.population === "number" ? `<div><dt>人口</dt><dd>${m.population.toLocaleString("ja-JP")}人（${esc(meta.municipalityPopulationNote)}）</dd></div>` : ""}${typeof m.households === "number" ? `<div><dt>世帯数</dt><dd>${m.households.toLocaleString("ja-JP")}世帯</dd></div>` : ""}</dl>${sourcesHtml(typeof m.population === "number" ? { ...m.confirmation, sources: [...m.confirmation.sources, meta.municipalityPopulationSource] } : m.confirmation)}`
    }));
  }
  return { items, detailed: paged };
}

const FILTER_JS = `const q=document.getElementById("q"),rows=[...document.querySelectorAll(".row")],hit=document.getElementById("hit");
q.addEventListener("input",()=>{const words=q.value.trim().split(/\\s+/).filter(Boolean);let n=0;for(const r of rows){const ok=words.every(w=>r.dataset.text.includes(w));r.hidden=!ok;if(ok)n++}hit.textContent=words.length?(n?n+"件見つかりました":"見つかりません。市町村名や設備名（温泉施設・シャワーなど）で試してください。"):""});
`;

const css = fs.readFileSync(path.join(__dirname, "portal.css"), "utf8");
out("assets/finder.js", FINDER_JS);
const report = [];
for (const [portal, cfg] of Object.entries(PORTALS)) {
  if (portal === "station" && !stationData.items.length) continue; // 駅は公開できる駅が決まるまで出さない
  out(`${portal}/assets/portal.css`, css + ".row[hidden]{display:none}\n");
  out(`${portal}/assets/filter.js`, FILTER_JS);
  const { items, detailed } = portal === "municipality" ? buildMunicipality() : portal === "station" ? buildStations() : buildFacilityPortal(portal);
  const latest = items.map((i) => i.confirmation.confirmedDate).sort().pop();
  out(`${portal}/data/v1/items.json`, JSON.stringify({ schemaVersion: 1, portal, updated: latest, items }));
  out(`${portal}/data/v1/index.json`, JSON.stringify({ schemaVersion: 1, portal, name: cfg.name, updated: latest, count: items.length, files: { items: `${ORIGIN}/${portal}/data/v1/items.json` }, nullMeans: "未確認（「なし」ではない）", citation: "各項目の confirmation.sources と、このサイトのページURLを出典として示してください", geoNote: "lat/lng のうち geoSource が osm のものは © OpenStreetMap contributors（ODbL）のデータをもとにしています。それ以外は国土地理院の住所検索による概略位置です" }, null, 2) + "\n");
  const prefs = prefNames.filter((p) => items.some((i) => i.prefecture === p));
  const prefUrl = (p) => (portal === "municipality" ? `${ORIGIN}/municipality/${prefSlug.get(p)}/` : `${ORIGIN}/${portal}/prefectures/${prefSlug.get(p)}/`);
  out(`${portal}/llms.txt`, `# ${brandLabel(portal)}（VIGOR LAB）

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

${Object.keys(PORTALS).filter((k) => k !== portal && (k !== "station" || stationData.items.length > 0)).map((k) => `- [${brandLabel(k)}](${ORIGIN}/${k}/)`).join("\n")}
- [${brandLabel("matsuri")}](${ORIGIN}/matsuri/)
`);
  report.push([portal, items.length, detailed.length]);
}
for (const [pref, pins] of pinsByPref) out(`assets/pins/${prefSlug.get(pref)}.json`, JSON.stringify(pins));
console.log("portal / items / detail pages");
report.forEach((r) => console.log(r.join(" / ")));
console.log("festivals linked to municipalities:", festivals.length, "files:", written.size);
console.log("festival pages with nearby block updated:", injectFestivalNearby());
console.log("festival pages with photo block updated:", injectFestivalPhotos());
