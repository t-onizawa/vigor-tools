// 駅ページ（パイロット）の選定と、駅から見た近隣の拾い方。座標が確定しているものだけを使う（推測で入れない）。
// 将来、グルメ・暮らしなどのカテゴリを足すときは BLOCKS に1行足し、同じ形（type/id/name/url/lat/lng）のデータを entities に入れる。
const fs = require("fs");
const path = require("path");

const SOURCE = path.join(__dirname, "stations-data.json");
const PILOT_LIMIT = 300;          // 公開する駅数の上限（2026-12-16 Founder決定: 150→300）
const MIN_PASSENGERS = 5000;      // 乗降客数（人/日）の下限（2026-12-16 Founder決定: 1万→5千）
const MIN_ITEMS = 3;              // 半径内の座標確定の施設・祭りの下限（薄いページを作らない）
const PER_PREF_CAP = 35;          // 1都県あたりの上限（東京に偏らず、関東全体に広げる）

// カテゴリごとの表示と半径。徒歩圏（グルメ・暮らし）は将来ここに足す（例: { type: "gourmet", title: "駅の近くで食べる", radiusKm: 1 }）
const BLOCKS = [
  { type: "festival", title: "近くの祭り", radiusKm: 10, limit: 5 },
  { type: "onsen", title: "近くの温泉・お風呂", radiusKm: 10, limit: 5 },
  { type: "michi-no-eki", title: "車で行く：近くの道の駅", radiusKm: 20, limit: 5 },
  { type: "shachuhaku", title: "車で行く：近くの車中泊スポット", radiusKm: 20, limit: 5 }
];

const rad = (d) => (d * Math.PI) / 180;
const hav = (a, b) => {
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};

function loadSource() {
  if (!fs.existsSync(SOURCE)) return { meta: {}, stations: [] };
  return JSON.parse(fs.readFileSync(SOURCE, "utf8"));
}

// 駅から見た近隣（座標が確定した施設・祭りだけ）。距離の近い順
function nearbyOf(entities, station, blocks = BLOCKS) {
  const out = [];
  for (const b of blocks) {
    const list = [];
    for (const e of entities) {
      if (e.type !== b.type || !e.exact) continue;
      const km = hav([station.lat, station.lng], e.pos);
      if (km <= b.radiusKm) list.push({ ...e, km });
    }
    list.sort((a, c) => a.km - c.km || a.name.localeCompare(c.name, "ja"));
    if (list.length) out.push({ block: b, total: list.length, items: list.slice(0, b.limit) });
  }
  return out;
}

// 公開する駅の選定。すでに公開した駅は外さず（URLを消さない）、上限まで条件を満たす駅を足す
function selectStations(entities, published) {
  const src = loadSource();
  const byId = new Map(src.stations.map((s) => [s.id, s]));
  const keep = published.map((p) => p.id);
  const cands = [];
  for (const s of src.stations) {
    if (keep.includes(s.id) || s.maxPassengers < MIN_PASSENGERS) continue;
    const near = nearbyOf(entities, s);
    const total = near.reduce((n, g) => n + g.total, 0);
    if (total < MIN_ITEMS) continue;
    cands.push({ s, total, cats: near.length });
  }
  cands.sort((a, b) => b.cats - a.cats || b.total - a.total || b.s.maxPassengers - a.s.maxPassengers);
  const room = Math.max(0, PILOT_LIMIT - keep.length);
  const perPref = {};
  published.forEach((p) => { perPref[p.prefecture] = (perPref[p.prefecture] || 0) + 1; });
  const added = [];
  for (const c of cands) {
    if (added.length >= room) break;
    if ((perPref[c.s.pref] || 0) >= PER_PREF_CAP) continue;
    perPref[c.s.pref] = (perPref[c.s.pref] || 0) + 1;
    added.push(c.s);
  }
  return { added, eligible: cands.length, meta: src.meta, byId };
}

// 施設・祭りから見た最寄りの公開駅（座標が確定しているものだけ）。直線距離の近い順
function nearestStations(stations, pos, maxKm = 8, limit = 3) {
  if (!pos) return [];
  return stations.map((s) => ({ s, km: hav(pos, [s.lat, s.lng]) })).filter((x) => x.km <= maxKm).sort((a, b) => a.km - b.km).slice(0, limit);
}

module.exports = { BLOCKS, PILOT_LIMIT, MIN_PASSENGERS, MIN_ITEMS, PER_PREF_CAP, hav, loadSource, nearbyOf, selectStations, nearestStations };
