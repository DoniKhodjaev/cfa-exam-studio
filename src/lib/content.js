import { parseContent, parseExtra, parseBank } from "./parse.js";
import bankText from "../../content/bank/cases.txt?raw";
import simpleText from "../../content/simple/simple.txt?raw";
import { EN, NUM, numOf, trText, addDict } from "./t.js";
import { GENERATORS, GEN_BY_MODULE, generate, rng } from "./generators.js";

// Тексты делит scripts/content-plugin.mjs: заголовки, термины, формулы и вопросы загружаются сразу, теория — с уроком
const files = import.meta.glob("../../content/*.txt", { query: "?core", import: "default", eager: true });
const theory = import.meta.glob("../../content/*.txt", { query: "?theory", import: "default" });
const theoryEn = import.meta.glob("../../content/en/[0-9]*.txt", { query: "?theory", import: "default" });

export const MODULES = {};
const FILE = {};
for (const [file, text] of Object.entries(files)) {
  const ru = parseContent(text);
  const list = EN ? parseContent(trText(text)) : ru;
  list.forEach((m, i) => {
    if (EN) {
      m.ru = m.en;
      // номер карточки не зависит от языка
      m.formulas.forEach((f, j) => (f.key = ru[i].formulas[j].name));
    }
    MODULES[m.id] = m;
    FILE[m.id] = file;
  });
}

// Теория урока вместе с соседями по файлу. После загрузки у урока стоит ready
const loading = {};
async function load(file) {
  const [text, en] = await Promise.all([theory[file](), EN && theoryEn[file.replace("/content/", "/content/en/")]()]);
  if (EN) addDict(en);
  for (const m of parseContent(EN ? trText(text) : text)) Object.assign(MODULES[m.id], { blocks: m.blocks, ready: true });
}
export const loadTheory = (id) =>
  (loading[FILE[id]] ||= load(FILE[id]).catch((err) => {
    delete loading[FILE[id]];
    throw err;
  }));

// дополнительные вопросы: только для тестов уроков и тренажёра
const extra = import.meta.glob("../../content/extra/*.txt", { query: "?raw", import: "default", eager: true });
for (const text of Object.values(extra)) for (const m of parseExtra(EN ? trText(text) : text)) MODULES[m.id].quiz.push(...m.quiz);

for (const l of (EN ? trText(simpleText) : simpleText).trim().split("\n")) {
  const k = l.indexOf(" | ");
  if (MODULES[l.slice(0, k)]) MODULES[l.slice(0, k)].simple = l.slice(k + 3);
}

const stage = (t) => ({ ...t, ids: Array.from({ length: t.n }, (_, i) => t.code + (i + 1)) });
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
].map(stage);
// Уроки до программы и после неё. Веса у них нет, в пробные и в счёт модулей они не входят
export const BASICS = stage({ code: "ST", n: 15, ru: "Основы с нуля", en: "Basics from zero" });
export const EXAM = stage({ code: "EX", n: 6, ru: "Экзамен", en: "The exam" });

export const TOPIC = Object.fromEntries([BASICS, ...TOPICS, EXAM].map((t) => [t.code, t]));
export const topicOf = (id) => TOPIC[id.slice(0, 2)];
export const placeOf = (id) => (topicOf(id).w ? `${topicOf(id).ru}, модуль ${id.slice(2)}` : `${topicOf(id).ru}, урок ${id.slice(2)}`);
export const ORDER = TOPICS.flatMap((t) => t.ids); // модули программы
export const COURSE = [...BASICS.ids, ...ORDER, ...EXAM.ids]; // весь курс
export const weight = (t) => (t.w[0] + t.w[1]) / 2;

const QMAP = {};
for (const m of Object.values(MODULES)) for (const q of m.quiz) QMAP[q.id] = q;

// ---------- Банковские разборы ----------
export const BANK = parseBank(EN ? trText(bankText) : bankText);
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
  modules: ORDER.length,
  questions: ORDER.reduce((n, id) => n + MODULES[id].quiz.length, 0),
  gens: GENERATORS.length,
  bank: Object.keys(BQ).length,
};

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
// Порядок вариантов: числа по возрастанию, как на экзамене; остальное перемешано.
// Числами считаются варианты, которые отличаются только ими: «5 лет, 2%» и «20 лет, 6%»
export function optionOrder(q, seed = 0) {
  if (q.sorted) return q.opts.map((_, i) => i);
  const idx = q.opts.map((_, i) => i);
  const nums = q.opts.map((o) => (o.match(NUM) || []).map(numOf));
  if (nums[0].length && new Set(q.opts.map((o) => o.replace(NUM, "#"))).size === 1) return idx.sort((a, b) => nums[a].reduce((d, x, k) => d || x - nums[b][k], 0));
  return rng(hash(q.id) + seed * 97).shuffle(idx);
}
