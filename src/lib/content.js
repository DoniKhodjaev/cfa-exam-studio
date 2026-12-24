import { parseContent, parseExtra, parseBank } from "./parse.js";
import { BY_TOPIC } from "./courses.js";
import bankText from "../../content/bank/cases.txt?raw";
import simpleText from "../../content/simple/simple.txt?raw";
import { GENERATORS, GEN_BY_MODULE, generate, rng } from "./generators.js";

const files = import.meta.glob("../../content/*.txt", { query: "?raw", import: "default", eager: true });

export const MODULES = {};
for (const text of Object.values(files)) for (const m of parseContent(text)) MODULES[m.id] = m;

// дополнительные вопросы: только для тестов уроков и тренажёра
const extra = import.meta.glob("../../content/extra/*.txt", { query: "?raw", import: "default", eager: true });
for (const text of Object.values(extra)) for (const m of parseExtra(text)) MODULES[m.id].quiz.push(...m.quiz);

for (const l of simpleText.trim().split("\n")) {
  const k = l.indexOf(" | ");
  if (MODULES[l.slice(0, k)]) MODULES[l.slice(0, k)].simple = l.slice(k + 3);
}

// Порядок тем — порядок изучения. w — вес на экзамене в %, s — сессия.
export const TOPICS = [
  { code: "QM", n: 11, ru: "Количественные методы", short: "Quant", en: "Quantitative Methods", w: [11, 14], s: 1, slug: "quantitative-methods" },
  { code: "EC", n: 8, ru: "Экономика", short: "Economics", en: "Economics", w: [6, 9], s: 1, slug: "economics" },
  { code: "FS", n: 12, ru: "Финансовая отчётность", short: "FSA", en: "Financial Statement Analysis", w: [11, 14], s: 1, slug: "financial-statement-analysis" },
  { code: "CF", n: 7, ru: "Корпоративные финансы", short: "Corporate", en: "Corporate Finance", w: [6, 9], s: 1, slug: "corporate-finance" },
  { code: "EQ", n: 12, ru: "Акции", short: "Equities", en: "Equities", w: [11, 14], s: 2, slug: "equities" },
  { code: "FI", n: 19, ru: "Облигации", short: "Fixed income", en: "Fixed Income", w: [11, 14], s: 2, slug: "fixed-income" },
  { code: "DE", n: 10, ru: "Деривативы", short: "Derivatives", en: "Derivatives and Risk Management", w: [6, 9], s: 2, slug: "derivatives" },
  { code: "AL", n: 7, ru: "Альтернативные инвестиции", short: "Alternatives", en: "Alternative Investments", w: [6, 9], s: 2, slug: "alternative-investments" },
  { code: "PC", n: 6, ru: "Портфель", short: "Portfolio", en: "Portfolio Construction", w: [8, 12], s: 2, slug: "portfolio-construction" },
  { code: "ET", n: 10, ru: "Этика", short: "Ethics", en: "Ethical and Professional Standards", w: [10, 15], s: 1, slug: "ethical-and-professional-standards" },
].map((t) => ({ ...t, ids: Array.from({ length: t.n }, (_, i) => t.code + (i + 1)) }));

export const TOPIC = Object.fromEntries(TOPICS.map((t) => [t.code, t]));
export const topicOf = (id) => TOPIC[id.slice(0, 2)];
export const ORDER = TOPICS.flatMap((t) => t.ids);
export const weight = (t) => (t.w[0] + t.w[1]) / 2;

const QMAP = {};
for (const m of Object.values(MODULES)) for (const q of m.quiz) QMAP[q.id] = q;

// ---------- Банковские разборы ----------
export const BANK = parseBank(bankText);
export const CASE = Object.fromEntries(BANK.map((c) => [c.id, c]));
const BQ = {};
const byModule = {};
for (const c of BANK) {
  c.qs = c.steps.flatMap((s) => s.items.filter((x) => x.q).map((x) => x.q));
  for (const q of c.qs) {
    BQ[q.id] = q;
    const l = (byModule[q.m] ||= []);
    if (!l.includes(c)) l.push(c);
  }
}
export const casesOf = (m) => byModule[m] || [];
// Условие к вопросу разбора, когда он встречается отдельно: таблицы прошлых шагов и текст текущего
export function caseContext(q) {
  const out = [];
  for (const st of CASE[q.bank].steps) {
    const k = st.items.findIndex((x) => x.q === q);
    if (k < 0) {
      out.push(...st.items.flatMap((x) => (x.blocks || []).filter((b) => b.t === "table")));
      continue;
    }
    out.push(...st.items.slice(0, k).flatMap((x) => (x.blocks || []).filter((b) => b.t === "table" || /\d/.test(b.s || ""))));
    break;
  }
  return out;
}

export function getQ(id) {
  if (id.startsWith("g:")) {
    const [, i, s] = id.split(":");
    return generate(+i, +s);
  }
  return QMAP[id] || BQ[id] || null;
}

export const testQs = (m) => MODULES[m].quiz.filter((q) => !q.mock).map((q) => q.id);
export const mockQs = (m) => MODULES[m].quiz.filter((q) => q.mock).map((q) => q.id);
export const gensOf = (m) => GEN_BY_MODULE[m] || [];
export const genId = (i, seed) => `g:${i}:${seed}`;
export const newSeed = () => 1 + Math.floor(Math.random() * 900000);
export const genName = (i) => GENERATORS[i]?.name;

export const COUNTS = {
  modules: Object.keys(MODULES).length,
  questions: Object.keys(QMAP).length,
  gens: GENERATORS.length,
  bank: Object.keys(BQ).length,
};

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const isNum = (s) => /^[−-]?[\d.,\s]+(%|×| bps| years| days| million| billion| UZS\/USD)?\.?$/.test(s);
const val = (s) => parseFloat(s.replace("−", "-").replace(/[^\d.-]/g, ""));

// Порядок вариантов: числа по возрастанию, как на экзамене; остальное перемешано.
export function optionOrder(q, seed = 0) {
  if (q.sorted) return q.opts.map((_, i) => i);
  const idx = q.opts.map((_, i) => i);
  if (q.opts.every(isNum)) return idx.sort((a, b) => val(q.opts[a]) - val(q.opts[b]));
  return rng(hash(q.id) + seed * 97).shuffle(idx);
}

export function videoLinks(id) {
  const t = topicOf(id);
  const n = +id.slice(2);
  const out = [];
  const skip = id === "QM3" || id === "EC6" || t.code === "ET";
  if (!skip) out.push({ label: "Видео и разбор: Ryan O'Connell, 2027", url: `https://ryanoconnellfinance.com/cfa/exam-2027/level-1/${t.slug}/?guide=2027#module-${n}` });
  for (const [n, url] of BY_TOPIC[t.code].items) out.push({ label: `По теме: ${n}`, url });
  out.push({ label: "Найти уроки по теме на YouTube", url: "https://www.youtube.com/results?search_query=" + encodeURIComponent(`CFA Level 1 ${MODULES[id].en}`) });
  return out;
}
