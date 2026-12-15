/*
 * 詳細ページの「Googleマップで開く」「ChatGPT / Claude / Geminiに相談」ボタンの共通処理。
 * - AI相談ボタンは、押すと質問文をクリップボードにコピーしてから各サービスを開く
 *   （ChatGPT・Claudeは ?q= も付けるが、ログイン状態などで文面が入らない場合がある。Geminiは文面を渡せない）
 * - クリックはGA4に送る: map_open_click / ai_consult_click / nearby_link_click
 *   パラメータ: service（gmaps/chatgpt/claude/gemini）, source_portal, item_id, source_page, link_type
 * 質問文には、そのページに載っている確認済みの事実だけを入れる（生成はビルド時・描画時に各ページ側で行う）。
 */
(function () {
  "use strict";
  var NOTE = "質問文をコピーしました。開いた画面に貼り付けて送ってください（文面が最初から入っている場合もあります）。";
  function send(name, params) {
    try { if (typeof window.gtag === "function") window.gtag("event", name, params); } catch (e) { /* 計測失敗はUIに影響させない */ }
  }
  document.addEventListener("click", function (ev) {
    // 相互リンク（近くの祭り・施設、市区町村ページ）のクリック計測: nearby_link_click
    var n = ev.target && ev.target.closest ? ev.target.closest("[data-nearby]") : null;
    if (n) {
      send("nearby_link_click", {
        link_type: "nearby",
        target_type: n.getAttribute("data-nearby"),
        source_portal: n.getAttribute("data-portal") || "",
        item_id: n.getAttribute("data-item") || "",
        target_id: n.getAttribute("data-target") || "",
        source_page: location.pathname,
        transport_type: "beacon"
      });
      return;
    }
    var a = ev.target && ev.target.closest ? ev.target.closest("[data-consult]") : null;
    if (!a) return;
    var kind = a.getAttribute("data-consult");
    var isMap = kind === "gmaps";
    send(isMap ? "map_open_click" : "ai_consult_click", {
      link_type: isMap ? "map_open" : "ai_consult",
      service: kind,
      source_portal: a.getAttribute("data-portal") || "",
      item_id: a.getAttribute("data-item") || "",
      source_page: location.pathname,
      transport_type: "beacon"
    });
    var prompt = a.getAttribute("data-prompt");
    if (isMap || !prompt) return;
    var scope = a.closest("[data-consult-scope]") || document;
    var note = scope.querySelector("[data-consult-note]");
    function done(ok) { if (note) note.textContent = ok ? NOTE : "質問文を自動でコピーできませんでした。下の文面を選んでコピーしてください。"; }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(prompt).then(function () { done(true); }, function () { done(false); });
      } else { done(false); }
    } catch (e) { done(false); }
  });
})();
