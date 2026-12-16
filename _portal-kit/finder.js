/*
 * 一覧トップの「探す」パネル（ポータル共通）。静的HTMLのまま、検索・絞り込み・並べ替えをブラウザ内で行う。
 * 使い方: <div class="finder2" data-finder-src="/station/data/finder.json" data-portal="station"></div>
 * - データは最初に操作したとき（フォーカス・タップ）に1回だけ読み込む（初期表示を重くしない）
 * - 名前の部分一致。かな（ひらがな／カタカナ）・ローマ字でも引ける（読みのあるカテゴリ）。空白区切りはAND
 * - 絞り込み: 都道府県、カテゴリごとの追加項目（駅は路線）。並べ替え: カテゴリに合った軸
 * - 表示は50件ずつ（スマホでも軽く動かす）
 * - GA4: finder_search / finder_filter / finder_show_more / finder_result_click
 */
(function () {
  "use strict";
  var PAGE = 50;

  // ---- 文字の正規化（全角半角・大文字小文字・カタカナ→ひらがな） ----
  function norm(s) {
    s = String(s || "").normalize("NFKC").toLowerCase();
    return s.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
  }

  // ---- ローマ字→ひらがな（ヘボン式・訓令式の主要な綴り）。入力途中の末尾は捨てて前方一致にする ----
  var R = {
    a: "あ", i: "い", u: "う", e: "え", o: "お", ka: "か", ki: "き", ku: "く", ke: "け", ko: "こ", sa: "さ", si: "し", shi: "し", su: "す", se: "せ", so: "そ",
    ta: "た", ti: "ち", chi: "ち", tu: "つ", tsu: "つ", te: "て", to: "と", na: "な", ni: "に", nu: "ぬ", ne: "ね", no: "の", ha: "は", hi: "ひ", hu: "ふ", fu: "ふ", he: "へ", ho: "ほ",
    ma: "ま", mi: "み", mu: "む", me: "め", mo: "も", ya: "や", yu: "ゆ", yo: "よ", ra: "ら", ri: "り", ru: "る", re: "れ", ro: "ろ", wa: "わ", wo: "を",
    ga: "が", gi: "ぎ", gu: "ぐ", ge: "げ", go: "ご", za: "ざ", zi: "じ", ji: "じ", zu: "ず", ze: "ぜ", zo: "ぞ", da: "だ", di: "ぢ", du: "づ", de: "で", "do": "ど",
    ba: "ば", bi: "び", bu: "ぶ", be: "べ", bo: "ぼ", pa: "ぱ", pi: "ぴ", pu: "ぷ", pe: "ぺ", po: "ぽ",
    kya: "きゃ", kyu: "きゅ", kyo: "きょ", sha: "しゃ", shu: "しゅ", sho: "しょ", sya: "しゃ", syu: "しゅ", syo: "しょ", cha: "ちゃ", chu: "ちゅ", cho: "ちょ", tya: "ちゃ", tyu: "ちゅ", tyo: "ちょ",
    nya: "にゃ", nyu: "にゅ", nyo: "にょ", hya: "ひゃ", hyu: "ひゅ", hyo: "ひょ", mya: "みゃ", myu: "みゅ", myo: "みょ", rya: "りゃ", ryu: "りゅ", ryo: "りょ",
    gya: "ぎゃ", gyu: "ぎゅ", gyo: "ぎょ", ja: "じゃ", ju: "じゅ", jo: "じょ", jya: "じゃ", jyu: "じゅ", jyo: "じょ", zya: "じゃ", zyu: "じゅ", zyo: "じょ",
    bya: "びゃ", byu: "びゅ", byo: "びょ", pya: "ぴゃ", pyu: "ぴゅ", pyo: "ぴょ", "-": "ー"
  };
  function romajiToHira(s) {
    var out = "", i = 0;
    while (i < s.length) {
      var c = s[i], rest = s.slice(i);
      if (c === "n" && (s[i + 1] === "'" || s[i + 1] === "n")) { out += "ん"; i += s[i + 1] === "'" ? 2 : (s[i + 2] && "aiueoy".indexOf(s[i + 2]) >= 0 ? 1 : 2); continue; }
      if (c === "n" && s[i + 1] && "aiueoy".indexOf(s[i + 1]) < 0) { out += "ん"; i += 1; continue; }
      if (s[i + 1] === c && "kstcpgzdbfhjmr".indexOf(c) >= 0) { out += "っ"; i += 1; continue; }
      var done = false;
      for (var len = 3; len >= 1; len--) {
        var k = rest.slice(0, len);
        if (R[k]) { out += R[k]; i += len; done = true; break; }
      }
      if (!done) break; // 入力途中（例: "kush"）は未変換部分を捨てて前方一致にする
    }
    return out;
  }

  function send(name, params) {
    try { if (typeof window.gtag === "function") window.gtag("event", name, params); } catch (e) { /* 計測失敗は表示に影響させない */ }
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var CONFIG = {
    station: { unit: "駅", suffix: "駅", sorts: [["pax", "乗降客数が多い順"], ["name", "名前順"], ["pref", "都道府県順"]], facet: { key: "l", label: "路線", all: "すべての路線", multi: true }, placeholder: "駅名・市町村・路線で探す", empty: "見つかりません。駅名の一部（例：大宮）や、市町村名・路線名で試してください。" },
    "michi-no-eki": { unit: "駅", suffix: "", sorts: [["pref", "都道府県順"], ["name", "名前順"], ["detail", "詳しい情報があるもの優先"]], toggle: { key: "d", label: "住所・設備まで確認済みのみ" }, placeholder: "道の駅名・市町村・設備（温泉・シャワーなど）で探す", empty: "見つかりません。道の駅名の一部や市町村名、設備名（温泉施設・シャワーなど）で試してください。" },
    onsen: { unit: "件", suffix: "", sorts: [["name", "名前順"], ["pref", "都道府県順"]], placeholder: "施設名・市町村で探す", empty: "見つかりません。施設名の一部や市町村名で試してください。" },
    shachuhaku: { unit: "件", suffix: "", sorts: [["name", "名前順"], ["pref", "都道府県順"]], placeholder: "施設名・市町村・設備で探す", empty: "見つかりません。施設名の一部や市町村名で試してください。" },
    municipality: { unit: "市区町村", suffix: "", sorts: [["pref", "都道府県順"], ["pop", "人口が多い順"], ["kana", "名前（五十音）順"]], toggle: { key: "d", label: "祭り・温泉・道の駅などの掲載があるもののみ" }, placeholder: "市区町村名・読み（ひらがな・ローマ字）で探す", empty: "見つかりません。市区町村名の一部や、ひらがな・ローマ字で試してください。" }
  };

  function start(root) {
    var portal = root.getAttribute("data-portal");
    var cfg = CONFIG[portal];
    if (!cfg) return;
    var src = root.getAttribute("data-finder-src");
    var data = null, loading = false, shown = PAGE, current = [], active = false, hayCache = null;

    // ---- UI ----
    var id = "finder-" + portal;
    var input = el("input", "search"); input.type = "search"; input.id = id + "-q"; input.setAttribute("aria-label", "名前で探す"); input.placeholder = cfg.placeholder; input.autocomplete = "off"; input.setAttribute("enterkeyhint", "search");
    var ctr = el("div", "finder-controls");
    function field(label, ctl) { var w = el("label", "finder-field"); var s = el("span", "finder-label", label); w.append(s, ctl); return w; }
    function attr(n) { try { return JSON.parse(root.getAttribute(n) || "[]"); } catch (e) { return []; } }
    var scoped = root.hasAttribute("data-scoped"); // 都道府県ページ: 都道府県の代わりに市区町村で絞る
    var sorts = scoped ? cfg.sorts.filter(function (s) { return s[0] !== "pref"; }) : cfg.sorts;
    var selPref = el("select", "finder-select");
    if (scoped) {
      var cities = attr("data-cities");
      if (cities.length > 1) { selPref.append(new Option("すべての市区町村", "")); cities.forEach(function (c) { selPref.append(new Option(c[0] + "（" + c[1] + "）", c[0])); }); ctr.append(field("市区町村", selPref)); }
    } else {
      selPref.append(new Option("すべての都道府県", ""));
      attr("data-prefs").forEach(function (p) { selPref.append(new Option(p[0] + "（" + p[1] + "）", p[0])); });
      ctr.append(field("都道府県", selPref));
    }
    var selFacet = null;
    if (cfg.facet) { selFacet = el("select", "finder-select"); selFacet.append(new Option(cfg.facet.all, "")); attr("data-facet").forEach(function (f) { selFacet.append(new Option(f[0] + "（" + f[1] + "）", f[0])); }); ctr.append(field(cfg.facet.label, selFacet)); }
    var selSort = el("select", "finder-select");
    sorts.forEach(function (s) { selSort.append(new Option(s[1], s[0])); });
    ctr.append(field("並び順", selSort));
    var tgl = null;
    if (cfg.toggle) { var tl = el("label", "finder-toggle"); tgl = el("input"); tgl.type = "checkbox"; tl.append(tgl, el("span", null, cfg.toggle.label)); ctr.append(tl); }
    var status = el("p", "count finder-status"); status.setAttribute("aria-live", "polite");
    var clear = el("button", "finder-clear", "条件をクリア"); clear.type = "button"; clear.hidden = true;
    var bar = el("div", "finder-bar"); bar.append(status, clear);
    var list = el("ul", "list finder-list"); list.hidden = true;
    var more = el("button", "finder-more"); more.type = "button"; more.hidden = true;
    var results = el("div", "finder-results"); results.append(list, more);
    root.replaceChildren(input, ctr, bar);
    var anchor = document.getElementById("finder-results-slot");
    if (anchor) anchor.append(results); else root.after(results);

    var hideTargets = [].slice.call(document.querySelectorAll("[data-finder-hide]"));

    // ---- データ読み込み（最初の操作で1回だけ） ----
    function load(cb) {
      if (data) return cb();
      if (loading) return;
      loading = true;
      status.textContent = "読み込み中…";
      fetch(src).then(function (r) { return r.json(); }).then(function (d) {
        data = d;
        hayCache = d.items.map(function (it) {
          var kana = norm(it.k || "");
          return { text: norm([it.n, cfg.suffix ? it.n + cfg.suffix : "", it.p, it.c, it.x, (it.l || []).join(" ")].join(" ")), kana: kana };
        });
        loading = false; cb();
      }).catch(function () { loading = false; status.textContent = "読み込めませんでした。下の都道府県一覧からお探しください。"; });
    }

    // ---- 絞り込みと並べ替え ----
    function words() { return norm(input.value).split(/\s+/).filter(Boolean); }
    function matchWord(w, h) {
      if (h.text.indexOf(w) >= 0 || (h.kana && h.kana.indexOf(w) >= 0)) return true;
      if (/^[a-z'\-]+$/.test(w)) { var k = romajiToHira(w); if (k && (h.kana.indexOf(k) >= 0 || h.text.indexOf(k) >= 0)) return true; }
      return false;
    }
    function compute() {
      var ws = words(), pref = selPref.value, fac = selFacet ? selFacet.value : "", tg = tgl && tgl.checked, sort = selSort.value;
      var out = [];
      for (var i = 0; i < data.items.length; i++) {
        var it = data.items[i], h = hayCache[i];
        if (pref && (scoped ? it.c !== pref : it.p !== pref)) continue;
        if (fac && (it.l || []).indexOf(fac) < 0) continue;
        if (tg && !it[cfg.toggle.key]) continue;
        var ok = true; for (var j = 0; j < ws.length; j++) { if (!matchWord(ws[j], h)) { ok = false; break; } }
        if (ok) out.push(i);
      }
      var I = data.items;
      var byName = function (a, b) { var ka = I[a].k, kb = I[b].k; if (!!ka !== !!kb) return ka ? -1 : 1; return String(ka || I[a].n).localeCompare(String(kb || I[b].n), "ja"); }; // 読みのあるものを五十音順で先に、読みのないものは名称順で後ろに
      var cmp = { name: byName, kana: byName, pop: function (a, b) { return (I[b].a || 0) - (I[a].a || 0) || a - b; }, pax: function (a, b) { return (I[b].a || 0) - (I[a].a || 0) || a - b; },
        pref: function (a, b) { return (I[a].pi - I[b].pi) || (I[b].d || 0) - (I[a].d || 0) || a - b; },
        detail: function (a, b) { return (I[b].d || 0) - (I[a].d || 0) || (I[a].pi - I[b].pi) || a - b; } }[sort];
      out.sort(cmp);
      return out;
    }

    function row(it, pos) {
      var li = el("li", "row"), h = el("h3"), a = el("a", null, it.n + cfg.suffix);
      a.href = it.u; if (it.e) a.rel = "noopener";
      a.addEventListener("click", function () { send("finder_result_click", { portal: portal, position: pos + 1, source_page: location.pathname, link_type: "finder_result", transport_type: "beacon" }); });
      h.append(a);
      var where = el("div", "where");
      var parts = [it.p + (it.c ? " " + it.c : "")];
      if (it.s) parts.push(it.s);
      where.textContent = parts.join("　｜　");
      li.append(h, where);
      return li;
    }

    function render() {
      var isActive = !!(words().length || selPref.value || (selFacet && selFacet.value) || (tgl && tgl.checked) || selSort.value !== sorts[0][0]);
      active = isActive;
      clear.hidden = !isActive;
      hideTargets.forEach(function (t) { t.hidden = isActive; });
      if (!isActive) { list.hidden = true; more.hidden = true; list.replaceChildren(); status.textContent = ""; return; }
      current = compute();
      var n = Math.min(current.length, shown);
      var frag = document.createDocumentFragment();
      for (var i = 0; i < n; i++) frag.append(row(data.items[current[i]], i));
      list.replaceChildren(frag);
      list.hidden = !current.length;
      status.textContent = current.length ? current.length + cfg.unit + "が見つかりました" + (current.length > n ? "（先頭の" + n + cfg.unit + "を表示）" : "") : cfg.empty;
      more.hidden = current.length <= n;
      if (!more.hidden) more.textContent = "さらに" + Math.min(PAGE, current.length - n) + cfg.unit + "を表示（残り" + (current.length - n) + cfg.unit + "）";
    }

    function update(resetShown) { if (resetShown) shown = PAGE; load(render); }

    var timer = null, sendTimer = null;
    input.addEventListener("input", function () {
      clearTimeout(timer); timer = setTimeout(function () { update(true); }, 60);
      clearTimeout(sendTimer);
      sendTimer = setTimeout(function () {
        var t = norm(input.value).trim(); if (!t) return;
        send("finder_search", { portal: portal, search_term: t.slice(0, 30), term_length: t.length, results: current.length, source_page: location.pathname, transport_type: "beacon" });
      }, 1200);
    });
    input.addEventListener("focus", function () { load(function () { status.textContent = ""; }); }, { once: true });
    function filt(type, ctl) {
      ctl.addEventListener("change", function () {
        update(true);
        var v = ctl.type === "checkbox" ? (ctl.checked ? "on" : "off") : ctl.value;
        setTimeout(function () { send("finder_filter", { portal: portal, filter_type: type, filter_value: String(v).slice(0, 40), results: current.length, source_page: location.pathname, transport_type: "beacon" }); }, 0);
      });
    }
    filt(scoped ? "city" : "prefecture", selPref); filt("sort", selSort);
    if (selFacet) filt("line", selFacet);
    if (tgl) filt("toggle", tgl);
    // 操作前に選択肢だけ先に読めるよう、セレクトを触ったときも読み込む
    [selPref, selFacet, selSort, tgl].forEach(function (c) { if (c) { c.addEventListener("focus", function () { load(function () {}); }, { once: true }); c.addEventListener("pointerdown", function () { load(function () {}); }, { once: true }); } });
    more.addEventListener("click", function () {
      shown += PAGE; render();
      send("finder_show_more", { portal: portal, shown: Math.min(shown, current.length), results: current.length, source_page: location.pathname, transport_type: "beacon" });
    });
    clear.addEventListener("click", function () {
      input.value = ""; selPref.value = ""; if (selFacet) selFacet.value = ""; if (tgl) tgl.checked = false; selSort.value = sorts[0][0];
      update(true); input.focus();
    });
  }

  function init() { [].forEach.call(document.querySelectorAll(".finder2[data-finder-src]"), start); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
