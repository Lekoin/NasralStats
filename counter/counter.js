(function () {
  var ENDPOINT = "https://CHANGE-ME.workers.dev/hit";
  var NUM_URL = "https://CHANGE-ME.workers.dev/num";

  if (location.hostname !== "lekoin.github.io") return;

  var id = "";
  try {
    id = localStorage.getItem("nasral_uid") || "";
    if (!id) {
      id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem("nasral_uid", id);
    }
  } catch (e) {}

  try {
    var body = JSON.stringify({ id: id });
    if (navigator.sendBeacon) navigator.sendBeacon(ENDPOINT, body);
    else fetch(ENDPOINT, { method: "POST", body: body, keepalive: true, mode: "cors" });
  } catch (e) {}

  var el = document.querySelector("[data-visitors]");
  if (el && window.fetch) {
    fetch(NUM_URL, { mode: "cors" })
      .then(function (r) { return r.text(); })
      .then(function (v) {
        var n = parseInt(v.trim(), 10);
        if (!isNaN(n)) el.textContent = n.toLocaleString("ru-RU");
      })
      .catch(function () {});
  }
})();
