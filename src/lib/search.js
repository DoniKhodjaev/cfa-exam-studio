// Поиск по урокам, терминам, формулам, видео и разборам
import { MODULES, ORDER, BANK, topicOf } from "./content.js";
import { VIDEOS } from "./videos.js";
import { stepsOf } from "./steps.js";

// «учет» находит «учёт»
export const fold = (s) => s.toLowerCase().replace(/ё/g, /* raw */ "е");

let INDEX = null;
function build() {
  const out = [];
  for (const id of ORDER) {
    const m = MODULES[id];
    out.push({ k: "m", t: m.ru, x: m.en, sub: `${topicOf(id).ru}, ${id}`, href: `#/m/${id}/0`, w: 4 });
    const sum = `#/m/${id}/${stepsOf(id).findIndex((s) => s.kind === "sum")}`; // шаг «Формулы и термины»
    for (const t of m.terms) out.push({ k: "t", t: t.en, x: t.ru, sub: t.ru, href: sum, w: 3 });
    for (const f of m.formulas) out.push({ k: "f", t: f.name, x: f.note, sub: m.ru, href: sum, w: 2 });
    for (const v of VIDEOS[id] || []) out.push({ k: "v", t: v.title || m.en, x: v.by, sub: `${v.by}, ${m.ru}`, href: `#/videos/${id}/${v.id}`, w: 1 });
  }
  for (const c of BANK) out.push({ k: "b", t: c.title, x: c.sum, sub: c.sum, href: `#/bank/${c.id}`, w: 2 });
  for (const e of out) {
    e.lt = fold(e.t);
    e.lx = fold(e.x || "");
  }
  return out;
}
export const KINDS = { m: "Урок", t: "Термин", f: "Формула", v: "Видео", b: "Разбор сделки" };

export function find(q, max = 40) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  INDEX ||= build();
  const full = words.join(" ");
  const hits = [];
  for (const e of INDEX) {
    if (!words.every((w) => e.lt.includes(w) || e.lx.includes(w))) continue;
    const s = (e.lt === full ? 60 : e.lt.startsWith(full) ? 40 : e.lt.includes(full) ? 25 : words.every((w) => e.lt.includes(w)) ? 15 : 0) + e.w - e.t.length / 200;
    hits.push([s, e]);
  }
  return hits.sort((a, b) => b[0] - a[0]).slice(0, max).map((h) => h[1]);
}
