// Делит урок на шаги: вступление, разделы, своя задача, формулы, тест.
import { MODULES, topicOf, gensOf } from "./content.js";
import { rng } from "./generators.js";

const cache = {};
const plain = (b) => [b.s, ...(b.p || []), ...(b.li || []), ...(b.rows ? b.rows.flat() : [])].filter(Boolean).join(" ").toLowerCase().replace(/[*`]/g, "");
// «Annuity due», «Ex-dividend date» → ищем по самому узнаваемому началу термина
const stem = (en) => en.toLowerCase().replace(/\s*\(.*\)/, "").replace(/s$/, "");

export function stepsOf(id) {
  if (cache[id]) return cache[id];
  const m = MODULES[id];
  const secs = [];
  m.blocks.forEach((b, i) => {
    if (b.t === "h") secs.push({ kind: "sec", title: b.s, blocks: [], at: i });
    else {
      if (!secs.length) secs.push({ kind: "sec", title: "Главное", blocks: [], at: i });
      secs.at(-1).blocks.push(b);
    }
  });
  // вопрос на память после раздела — по термину, который в этом разделе уже встретился
  const free = [...m.terms];
  const text = secs.map((s) => (s.title + " " + s.blocks.map(plain).join(" ")).toLowerCase());
  secs.forEach((s, i) => {
    let k = free.findIndex((t) => text[i].includes(stem(t.en)));
    // своего термина нет — спрашиваем встретившийся раньше
    if (k < 0) k = free.findIndex((t) => text.slice(0, i).some((x) => x.includes(stem(t.en))));
    if (k >= 0) s.recall = free.splice(k, 1)[0];
  });
  const steps = [{ kind: "intro", title: "О чём урок" }, ...secs];
  if (gensOf(id).length) steps.push({ kind: "try", title: "Реши сам" });
  steps.push({ kind: "sum", title: m.formulas.length ? "Формулы и термины" : "Термины" }, { kind: "test", title: "Тест урока" });
  return (cache[id] = steps);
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
