const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { findBrowser } = require("./render.cjs");

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

function strip(html) {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

function parseCount(text) {
  const s = String(text).replace(/\s/g, "").replace(",", ".").toUpperCase();
  const m = s.match(/^([\d.]+)\s*([KM])?$/);
  if (!m) return null;
  let n = parseFloat(m[1]);
  if (m[2] === "K") n *= 1000;
  if (m[2] === "M") n *= 1000000;
  return Math.round(n);
}

function parseDuration(text) {
  const s = String(text).toLowerCase();
  const h = s.match(/(\d+)\s*h/);
  const m = s.match(/(\d+)\s*m/);
  const total = (h ? Number(h[1]) : 0) + (m ? Number(m[1]) / 60 : 0);
  return total > 0 ? total : null;
}

function isDateCell(text) {
  return /^(today|yesterday|\d+\s+days?\s+ago|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{4})$/i.test(String(text).trim());
}

function dateOf(text, now) {
  const s = String(text).trim().toLowerCase();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (s === "today") return d;
  if (s === "yesterday") { d.setDate(d.getDate() - 1); return d; }
  const ago = s.match(/^(\d+)\s+days?\s+ago$/);
  if (ago) { d.setDate(d.getDate() - Number(ago[1])); return d; }
  const abs = s.match(/^([a-z]{3})[a-z]*\s+(\d{1,2}),?\s+(\d{4})$/);
  if (abs && MONTHS[abs[1]] !== undefined) return new Date(Number(abs[3]), MONTHS[abs[1]], Number(abs[2]));
  return null;
}

function parseStreams(dom, now) {
  const out = [];
  for (const row of dom.matchAll(/<tr[\s\S]*?<\/tr>/g)) {
    const cells = [...row[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => strip(c[1]));
    if (cells.length < 6) continue;
    const di = cells.findIndex(isDateCell);
    if (di < 0 || di + 3 >= cells.length) continue;
    const date = dateOf(cells[di], now);
    const hours = parseDuration(cells[di + 1]);
    const avg = parseCount(cells[di + 2]);
    const peak = parseCount(cells[di + 3]);
    if (!date || !hours || avg === null) continue;
    out.push({ date, hours, avg, peak: peak || avg, title: cells[di - 1] || "" });
  }
  return out;
}

function dumpDom(browser, url, budget) {
  const profile = path.join(process.env.TEMP || ".", "nasral-edge-" + Date.now() + "-" + Math.floor(Math.random() * 1e6));
  const r = spawnSync(browser, [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    "--user-data-dir=" + profile, "--virtual-time-budget=" + budget, "--dump-dom", url,
  ], { encoding: "utf8", timeout: 90000, maxBuffer: 64 * 1024 * 1024, windowsHide: true });
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  return r.stdout || "";
}

function readChannels(file) {
  const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const map = new Map();
  for (let i = 1; i < lines.length; i++) {
    const [name, platform, login] = lines[i].split(";").map((s) => s.trim());
    if (!name || !platform || !login) continue;
    map.set(name, { platform, login });
  }
  return map;
}

// собирает средний онлайн и часы за дни ивента
async function collect(cfg, root, log) {
  const browser = findBrowser();
  if (!browser) throw new Error("нет браузера для чтения streamerstats.com");
  const channels = readChannels(path.resolve(root, cfg["каналы"] || "каналы.csv"));
  const start = new Date((cfg["начало_ивента"] || "2026-11-30") + "T00:00:00");
  const now = new Date();
  const result = [];
  const failed = [];

  const pause = () => new Promise((r) => setTimeout(r, 1200));
  for (const [name, ch] of channels) {
    const url = `https://streamerstats.com/${ch.platform}/channels/${ch.login}?tab=streams`;
    let rows = [];
    for (const budget of [15000, 22000]) {
      try {
        rows = parseStreams(dumpDom(browser, url, budget), now);
      } catch (e) {
        rows = [];
      }
      if (rows.length) break;
    }
    const eventRows = rows.filter((r) => r.date >= start);
    if (!eventRows.length) {
      failed.push(name);
      log("  × " + name + ": нет стримов с " + new Date(start.getTime() - start.getTimezoneOffset() * 60000).toISOString().slice(0, 10) + (rows.length ? "" : " (страница не открылась)"));
      continue;
    }
    const hours = eventRows.reduce((s, r) => s + r.hours, 0);
    const viewers = Math.round(eventRows.reduce((s, r) => s + r.avg * r.hours, 0) / hours);
    result.push({ name, viewers, hours: Math.round(hours * 10) / 10, streams: eventRows.length });
    log("  · " + name + ": " + viewers + " зрителей, " + (Math.round(hours * 10) / 10) + " ч");
    await pause();
  }
  return { result, failed };
}

function updateCsv(file, rows) {
  const existing = [];
  if (fs.existsSync(file)) {
    const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    for (const line of text.split(/\r?\n/).slice(1)) {
      const p = line.split(";").map((s) => s.trim());
      if (p[0]) existing.push({ name: p[0], raw: line });
    }
  }
  const byName = new Map(rows.map((r) => [r.name.toLowerCase(), r]));
  const used = new Set();
  const out = [];
  for (const e of existing) {
    const u = byName.get(e.name.toLowerCase());
    if (u) { out.push(`${e.name};${u.viewers};${u.hours}`); used.add(u.name.toLowerCase()); }
    else out.push(e.raw);
  }
  for (const r of rows) if (!used.has(r.name.toLowerCase())) out.push(`${r.name};${r.viewers};${r.hours}`);
  fs.writeFileSync(file, "участник;зрители;часы\n" + out.join("\n") + "\n", "utf8");
}

module.exports = { collect, updateCsv, parseStreams, parseCount, parseDuration, dateOf };
