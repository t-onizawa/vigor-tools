// 近くの施設・祭りを拾う（VIGOR内の相互リンク）。ビルド時に静的HTMLへ書き出す。
// 並び順: 両方に座標があれば実距離。座標が無いものは、同じ市区町村→市区町村の代表点どうしの距離の順。
// 「約◯km」は両方の座標があるときだけ表示する（概略位置どうしの距離は表示しない）。
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const muniGeo = fs.existsSync(path.join(__dirname, "muni-geo.json")) ? JSON.parse(fs.readFileSync(path.join(__dirname, "muni-geo.json"), "utf8")) : {};
const R = 6371;
const rad = (d) => (d * Math.PI) / 180;
const hav = (a, b) => {
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};
const LIMIT = 3;
const MAX_EXACT_KM = 40;
const MAX_APPROX_KM = 25;
const LABEL = { festival: "祭り", "michi-no-eki": "道の駅", onsen: "日帰り温泉・お風呂", shachuhaku: "車中泊スポット" };
const HEADING = { festival: "近くの祭り", "michi-no-eki": "近くの道の駅", onsen: "近くの温泉・お風呂", shachuhaku: "近くの車中泊スポット" };

function makeEntities({ data, festivals, detailPath, hasDetail }) {
  const list = [];
  const push = (type, i, url) => {
    const exact = typeof i.lat === "number" && typeof i.lng === "number";
    const code = i.municipalityCode;
    const pos = exact ? [i.lat, i.lng] : muniGeo[code] || null;
    list.push({ type, id: i.id, name: i.name, url, code, exact, pos });
  };
  festivals.forEach((f) => push("festival", f, `/matsuri/festivals/${f.id}/`));
  for (const p of ["michi-no-eki", "onsen", "shachuhaku"]) {
    data[p].items.forEach((i) => { if (hasDetail(p, i)) push(p, i, detailPath(p, i)); });
  }
  return list;
}

function nearby(entities, self, types) {
  const out = {};
  for (const t of types) {
    const cands = [];
    for (const e of entities) {
      if (e.type !== t || (e.type === self.type && e.id === self.id)) continue;
      let km = null;
      let exact = false;
      if (self.exact && e.exact) { km = hav(self.pos, e.pos); exact = true; }
      else if (self.code && self.code === e.code) km = 0;
      else if (self.pos && e.pos) km = hav(self.pos, e.pos);
      if (km === null) continue;
      if (km > (exact ? MAX_EXACT_KM : MAX_APPROX_KM)) continue;
      cands.push({ ...e, km, showKm: exact });
    }
    cands.sort((a, b) => a.km - b.km || a.name.localeCompare(b.name, "ja"));
    if (cands.length) out[t] = cands.slice(0, LIMIT);
  }
  return out;
}

const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const kmText = (km) => `約${km < 10 ? km.toFixed(1) : Math.round(km)}km`;

function nearbyHtml(selfType, selfId, groups, cls = "links") {
  return Object.entries(groups).map(([t, items]) =>
    `<h2>${HEADING[t]}</h2><ul class="${cls} nearby">${items.map((e) => `<li><a href="${esc(e.url)}" data-nearby="${t}" data-portal="${selfType}" data-item="${esc(selfId)}" data-target="${esc(e.id)}">${esc(e.name)}${e.showKm ? `<span class="km">${kmText(e.km)}</span>` : ""}</a></li>`).join("")}</ul>`
  ).join("");
}

module.exports = { makeEntities, nearby, nearbyHtml, HEADING, LABEL, ROOT };
