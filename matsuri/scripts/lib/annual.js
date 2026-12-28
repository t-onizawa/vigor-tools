// 年越し表示（例年表示）の判定。日付データは書き換えず、表示だけを切り替える。
// 条件: その年の開催が終了済み(ended)で、その年が今年より前、かつ schedulePattern から安全に「例年○月…」を作れる祭り。
// 作れない祭り（隔年・数年に一度・旧暦・年度ごとに変わる等）は対象外で、現状の表示を保つ。
// 同じ判定が shared/festival-list.js と shared/festival-detail.js にもある（ブラウザ側）。変更するときは3箇所を揃える。
function todayJst() {
  // 検証用: MATSURI_TODAY=2027-01-01 で基準日を差し替えられる
  if (/^\d{4}-\d{2}-\d{2}$/.test(process.env.MATSURI_TODAY || "")) return process.env.MATSURI_TODAY;
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date());
}

// schedulePattern → 「7月第1金曜・土曜」のような核になる語句。安全に作れなければ null
function annualPhrase(pattern) {
  let p = String(pattern || "").normalize("NFKC").trim();
  p = p.replace(/\([^)]*\)/g, "").trim();
  p = p.replace(/^(毎年|例年)/, "").replace(/(に開催|開催|固定)$/, "").trim();
  p = p.replace(/(頃|ごろ)$/, "");
  if (!p) return null;
  if (/^(春|夏|秋|冬)$/.test(p)) return p;
  if (/^\d{1,2}月[0-9月日第一二三四上中下旬末最終土曜金・〜~とそ前の翌初からの間]*$/.test(p) && !/第.*第/.test(p)) return p;
  return null;
}

// 現在年の項目を優先し、なければ最も近い将来、なければ最新の過去を選ぶ（festival-list.js と同じ規則）
function pickYearlyInfo(festival, year) {
  const list = (festival.yearlyInfo || []).filter((e) => e && Number.isFinite(e.year));
  if (!list.length) return null;
  const now = list.find((e) => e.year === year);
  if (now) return now;
  const future = list.filter((e) => e.year > year).sort((a, b) => a.year - b.year);
  if (future.length) return future[0];
  return list.sort((a, b) => b.year - a.year)[0];
}

// 例年表示にするなら語句を返す。対象外は null
function annualCore(festival, entry, today = todayJst()) {
  if (!entry || entry.eventStatus !== "ended") return null;
  if (!(entry.year < Number(today.slice(0, 4)))) return null;
  return annualPhrase(festival.constantInfo && festival.constantInfo.schedulePattern);
}

module.exports = { todayJst, annualPhrase, pickYearlyInfo, annualCore };
