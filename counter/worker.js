const ALLOW_ORIGIN = "https://lekoin.github.io";

const cors = {
  "Access-Control-Allow-Origin": ALLOW_ORIGIN,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Max-Age": "86400",
};

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, cors),
  });
}

function plain(s, status) {
  return new Response(String(s), {
    status: status || 200,
    headers: Object.assign({ "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, cors),
  });
}

async function inc(kv, key) {
  const n = (Number(await kv.get(key)) || 0) + 1;
  await kv.put(key, String(n));
  return n;
}

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const kv = env.COUNTER;
    if (!kv) return json({ error: "KV binding COUNTER is missing" }, 500);

    const url = new URL(request.url);
    const day = todayUtc();

    if (url.pathname === "/hit" || url.pathname === "/") {
      if (request.method !== "POST") return json({ hint: "POST /hit with {\"id\":\"...\"}" }, 405);

      let id = "";
      try {
        const raw = await request.text();
        if (raw) id = String((JSON.parse(raw) || {}).id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
      } catch (e) {}

      const visits = await inc(kv, "v:total");
      const visitsToday = await inc(kv, "v:day:" + day);

      let uniques = Number(await kv.get("u:total")) || 0;
      let uniquesToday = Number(await kv.get("u:day:" + day)) || 0;

      if (id) {
        if (!(await kv.get("u:all:" + id))) {
          uniques = await inc(kv, "u:total");
          await kv.put("u:all:" + id, "1");
        }
        const seenToday = "u:seen:" + day + ":" + id;
        if (!(await kv.get(seenToday))) {
          uniquesToday = await inc(kv, "u:day:" + day);
          await kv.put(seenToday, "1", { expirationTtl: 172800 });
        }
      }

      return json({ visits: visits, uniques: uniques, visitsToday: visitsToday, uniquesToday: uniquesToday, day: day });
    }

    if (url.pathname === "/stats") {
      const list = await kv.list({ prefix: "v:day:", limit: 120 });
      const days = [];
      for (const k of list.keys) {
        const d = k.name.slice(6);
        days.push({
          day: d,
          visits: Number(await kv.get(k.name)) || 0,
          uniques: Number(await kv.get("u:day:" + d)) || 0,
        });
      }
      days.sort((a, b) => (a.day < b.day ? 1 : -1));
      return json({
        visits: Number(await kv.get("v:total")) || 0,
        uniques: Number(await kv.get("u:total")) || 0,
        days: days.slice(0, 14),
      });
    }

    if (url.pathname === "/num") {
      return plain(Number(await kv.get("u:total")) || 0);
    }

    return json({ error: "not found" }, 404);
  },
};
