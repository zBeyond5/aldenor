/* Multiplayer mínimo atrás de feature flag (?coop=1 ou
   localStorage aldenor.coop=1). Sem flag, nada muda no solo.
   Cliente só envia intenções ao servidor autoritativo local. */
(function () {
  var on = /[?&]coop=1/.test(location.search) || localStorage.getItem("aldenor.coop") === "1";
  if (!on) return;
  var base = localStorage.getItem("aldenor.coop.server") || "http://127.0.0.1:8787";
  var box = document.createElement("div");
  box.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99;background:rgba(20,16,12,.92);color:#e8dcc0;border:1px solid #8a6d3b;border-radius:10px;padding:10px;font:13px sans-serif;max-width:280px";
  box.innerHTML = "<b>Coop (experimental)</b><div id=coop-status>servidor: " + base + "</div>" +
    "<button id=coop-create>Criar campanha</button> <button id=coop-ready>Pronto</button> <button id=coop-move>Andar →</button>";
  document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(box); });
  var st = {};
  function show(m) { box.querySelector("#coop-status").textContent = m; }
  function call(path, body) {
    return fetch(base + path, { method: "POST", headers: { "content-type": "application/json", "x-token": st.token || "" }, body: JSON.stringify(body || {}) }).then(function (r) { return r.json(); });
  }
  box.addEventListener("click", function (e) {
    if (e.target.id === "coop-create") call("/campaigns", { name: "Kael" }).then(function (r) {
      st = r; show("campanha " + r.campaignId.slice(0, 8) + " · convite: " + r.invite);
    }).catch(function () { show("servidor local indisponível"); });
    if (e.target.id === "coop-ready" && st.campaignId) call("/campaigns/" + st.campaignId + "/ready").then(function (r) { st.snapshot = r.snapshot; show("fase: " + r.snapshot.phase); });
    if (e.target.id === "coop-move" && st.campaignId) call("/campaigns/" + st.campaignId + "/command",
      { id: "cmd-" + Date.now(), actorId: st.playerId, type: "explore.move", payload: { dx: 1, dy: 0 }, revision: st.snapshot.revision })
      .then(function (r) { if (r.snapshot) st.snapshot = r.snapshot; show(r.ok ? "moveu · rev " + r.revision : r.error); });
  });
})();
