(function () {
  var ENDPOINT = "https://nasral-count.qxuisobr1.workers.dev/hit";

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
})();
