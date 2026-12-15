/*
 * 地域の地図（カテゴリ切り替え・ピン→詳細ページ）。全ポータル共通。
 * 使い方: <div class="geo-map" data-pins="/assets/pins/saitama.json" data-center="35.99,139.08" data-zoom="10" data-radius-km="30" data-center-label="秩父市"></div>
 * - 画面に近づくまで何も読み込まない（Leaflet本体も地図タイルも遅延読み込み）
 * - 緯度経度のある施設・祭りだけをピンにする（推測で置かない）
 * - 地図データ © OpenStreetMap contributors（ODbL）。Leaflet は cdnjs から整合性ハッシュ付きで読み込む
 * - GA4: map_pin_click / map_filter_change（pin_type, item_id, source_page, source_portal）
 */
(function () {
  "use strict";
  var LEAFLET = {
    js: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js",
    jsIntegrity: "sha384-NElt3Op+9NBMCYaef5HxeJmU4Xeard/Lku8ek6hoPTvYkQPh3zLIrJP7KiRocsxO",
    css: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css",
    cssIntegrity: "sha384-c6Rcwz4e4CITMbu/NBmnNS8yN2sC3cUElMEMfP3vqqKFp7GOYaaBBCqmaWBjmkjb"
  };
  var TYPES = {
    "michi-no-eki": { label: "道の駅", color: "#1d6b3a" },
    onsen: { label: "日帰り温泉", color: "#0b6e6e" },
    shachuhaku: { label: "車中泊", color: "#3d3a8c" },
    festival: { label: "祭り", color: "#b3261e" }
  };
  var leafletPromise = null;

  function send(name, params) {
    try { if (typeof window.gtag === "function") window.gtag("event", name, params); } catch (e) { /* 計測失敗は表示に影響させない */ }
  }

  function loadLeaflet() {
    if (leafletPromise) return leafletPromise;
    leafletPromise = new Promise(function (resolve, reject) {
      var link = document.createElement("link");
      link.rel = "stylesheet"; link.href = LEAFLET.css; link.integrity = LEAFLET.cssIntegrity; link.crossOrigin = "";
      document.head.appendChild(link);
      var script = document.createElement("script");
      script.src = LEAFLET.js; script.integrity = LEAFLET.jsIntegrity; script.crossOrigin = ""; script.async = true;
      script.onload = function () { resolve(window.L); };
      script.onerror = reject;
      document.head.appendChild(script);
    });
    return leafletPromise;
  }

  function distKm(a, b) {
    var R = 6371, rad = Math.PI / 180;
    var dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }

  function build(root) {
    if (root.__built) return;
    root.__built = true;
    var pinsUrl = root.getAttribute("data-pins");
    var portal = root.getAttribute("data-portal") || "";
    var center = (root.getAttribute("data-center") || "").split(",").map(Number);
    var hasCenter = center.length === 2 && isFinite(center[0]) && isFinite(center[1]);
    var radius = Number(root.getAttribute("data-radius-km")) || 0;
    var centerLabel = root.getAttribute("data-center-label") || "";
    Promise.all([loadLeaflet(), fetch(pinsUrl).then(function (r) { return r.json(); })]).then(function (res) {
      var L = res[0];
      var pins = res[1].filter(function (p) { return typeof p.lat === "number" && typeof p.lng === "number"; });
      if (hasCenter && radius) pins = pins.filter(function (p) { return distKm(center, [p.lat, p.lng]) <= radius; });
      if (!pins.length && !hasCenter) { root.hidden = true; return; }
      var counts = {};
      pins.forEach(function (p) { counts[p.t] = (counts[p.t] || 0) + 1; });

      var controls = document.createElement("div");
      controls.className = "geo-map-controls";
      controls.setAttribute("role", "group");
      controls.setAttribute("aria-label", "表示する種類");
      var mapEl = document.createElement("div");
      mapEl.className = "geo-map-canvas";
      var note = document.createElement("p");
      note.className = "geo-map-note";
      note.innerHTML = "ピンは緯度経度が分かっている施設・祭りだけです。地図：<a href=\"https://www.openstreetmap.org/copyright\" rel=\"noopener\">© OpenStreetMap contributors</a>";
      root.replaceChildren(controls, mapEl, note);

      var map = L.map(mapEl, { scrollWheelZoom: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
      var layers = {};
      Object.keys(TYPES).forEach(function (t) { layers[t] = L.layerGroup(); });
      pins.forEach(function (p) {
        var t = TYPES[p.t]; if (!t) return;
        var icon = L.divIcon({ className: "geo-pin", html: "<span style=\"background:" + t.color + "\"></span>", iconSize: [22, 22], iconAnchor: [11, 11] });
        var m = L.marker([p.lat, p.lng], { icon: icon, title: p.n, keyboard: true });
        var pop = document.createElement("div");
        var a = document.createElement("a");
        a.href = p.u; a.textContent = p.n; a.className = "geo-pop-link";
        var kind = document.createElement("div");
        kind.className = "geo-pop-kind"; kind.textContent = t.label;
        pop.append(a, kind);
        a.addEventListener("click", function () {
          send("map_pin_click", { pin_type: p.t, item_id: p.i, source_portal: portal, source_page: location.pathname, link_type: "map_pin", transport_type: "beacon" });
        });
        m.bindPopup(pop);
        m.addTo(layers[p.t]);
      });
      Object.keys(layers).forEach(function (k) { layers[k].addTo(map); });

      Object.keys(TYPES).forEach(function (k) {
        if (!counts[k]) return;
        var label = document.createElement("label");
        label.className = "geo-chip";
        var cb = document.createElement("input");
        cb.type = "checkbox"; cb.checked = true;
        var dot = document.createElement("i"); dot.style.background = TYPES[k].color;
        var txt = document.createElement("span"); txt.textContent = TYPES[k].label + "（" + counts[k] + "）";
        label.append(cb, dot, txt);
        cb.addEventListener("change", function () {
          if (cb.checked) layers[k].addTo(map); else map.removeLayer(layers[k]);
          send("map_filter_change", { pin_type: k, checked: cb.checked ? 1 : 0, source_portal: portal, source_page: location.pathname, transport_type: "beacon" });
        });
        controls.append(label);
      });

      var pts = pins.map(function (p) { return [p.lat, p.lng]; });
      if (hasCenter) {
        pts.push(center);
        var c = L.circleMarker(center, { radius: 7, color: "#1b2430", weight: 2, fillColor: "#ffffff", fillOpacity: 1 }).addTo(map);
        if (centerLabel) c.bindTooltip(centerLabel + (root.getAttribute("data-center-exact") ? "" : "（概略の位置）"));
      }
      if (pts.length === 1) map.setView(pts[0], Number(root.getAttribute("data-zoom")) || 12);
      else map.fitBounds(L.latLngBounds(pts), { padding: [28, 28], maxZoom: 13 });
      setTimeout(function () { map.invalidateSize(); }, 200);
    }).catch(function () { root.hidden = true; });
  }

  function init() {
    var roots = document.querySelectorAll(".geo-map[data-pins]");
    if (!roots.length) return;
    if (!("IntersectionObserver" in window)) { roots.forEach(build); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); build(e.target); } });
    }, { rootMargin: "300px" });
    roots.forEach(function (r) { io.observe(r); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
