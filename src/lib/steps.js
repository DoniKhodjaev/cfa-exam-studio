// Делит урок на шаги: вступление, разделы, своя задача, итоги, тест.
// Названия шагов известны сразу, их содержание — после загрузки теории (loadTheory).
import { MODULES, topicOf, gensOf } from "./content.js";
import { rng } from "./generators.js";

const cache = {};
const raw = (b) => [b.s, b.q, ...(b.p || []), ...(b.a || []), ...(b.li || []), ...(b.rows ? b.rows.flat() : [])].filter(Boolean).join(" ");
const plain = (b) => raw(b).replace(/[*`]/g, "");
// «Annuity due», «Ex-dividend date» → ищем по самому узнаваемому началу термина
const stem = (en) => en.toLowerCase().replace(/\s*\(.*\)/, "").replace(/s$/, "");

export function stepsOf(id) {
  const m = MODULES[id];
  const key = id + (m.ready ? "" : "?");
  if (cache[key]) return cache[key];
  const secs = [];
  for (const b of m.blocks) {
    if (b.t === "h") secs.push({ kind: "sec", title: b.s, blocks: [] });
    else secs.at(-1).blocks.push(b);
  }
  // Вопрос на память после раздела — по термину, который в нём объяснили: впервые выделили жирным.
  // Невыделенный термин считаем объяснённым там, где он впервые встретился
  const text = secs.map((s) => (s.title + " " + s.blocks.map(plain).join(" ")).toLowerCase());
  const bold = secs.map((s) => (s.blocks.map(raw).join(" ").match(/\*\*[^*]+\*\*/g) || []).join(" ").toLowerCase());
  const at = (en) => {
    const k = bold.findIndex((x) => x.includes(stem(en)));
    return k < 0 ? text.findIndex((x) => x.includes(stem(en))) : k;
  };
  const free = m.terms.map((t) => ({ t, at: at(t.en) })).filter((x) => x.at >= 0);
  if (m.ready) secs.forEach((s, i) => {
    let k = free.findIndex((x) => x.at === i);
    // своего термина нет — спрашиваем объяснённый раньше
    if (k < 0) k = free.findIndex((x) => x.at < i);
    if (k >= 0) s.recall = free.splice(k, 1)[0].t;
  });
  const steps = [{ kind: "intro", title: "О чём урок" }, ...secs];
  if (gensOf(id).length) steps.push({ kind: "try", title: "Реши сам" });
  steps.push({ kind: "sum", title: "Итоги урока" }, { kind: "test", title: "Тест урока" });
  return (cache[key] = steps);
}

// Определение → термин, три варианта
export function recallOptions(id, term) {
  const own = MODULES[id].terms.filter((t) => t.en !== term.en);
  const near = topicOf(id).ids.flatMap((x) => MODULES[x].terms).filter((t) => t.en !== term.en && !own.some((o) => o.en === t.en));
  let h = 7;
  for (const c of id + term.en) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const r = rng(h);
  const wrong = [...r.shuffle(own), ...r.shuffle(near)].slice(0, 2);
  return r.shuffle([term, ...wrong]);
}
