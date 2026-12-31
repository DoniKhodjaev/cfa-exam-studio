// Наборы вопросов: тест урока, тест темы, тренажёр, повторение, пробный экзамен.
import { MODULES, TOPICS, TOPIC, ORDER, testQs, mockQs, gensOf, genId, newSeed, getQ, optionOrder, weight } from "./content.js";
import { rng } from "./generators.js";
import { numOf, plainNum } from "./t.js";
import { set, get, record, dueErrors, accuracy, PASS, errKey } from "./store.js";

const shuffle = (a, seed = newSeed()) => rng(seed).shuffle(a);

// Ответы теста, где разбор в конце. Пропуск — не ошибка: в журнал он не идёт
const answered = (run) =>
  Object.entries(run.picks)
    .map(([i, p]) => ({ q: getQ(run.ids[i]), id: run.ids[i], ok: p.ok }))
    .filter((x) => x.q)
    .map(({ q, id, ok }) => ({ id, m: q.m, ok }));

function startRun(run) {
  // ответы брошенного теста не пропадают
  const old = get().run;
  if (old && !old.done && old.fb === "end") record(answered(old));
  set({ run: { seed: newSeed(), i: 0, picks: {}, spent: 0, done: false, ...run } });
  location.hash = "#/run";
}

// Название не хранится вместе с тестом: язык могли сменить посередине
export function runTitle(run) {
  if (run.kind === "module") return `Тест: ${MODULES[run.m].ru}`;
  if (run.kind === "topic") return `Тест темы: ${TOPIC[run.topic].ru}`;
  if (run.kind === "num") return "Расчёты без вариантов";
  if (run.kind === "review") return "Повторение ошибок";
  return run.kind === "mini" ? "Мини-пробный" : "Тренировка";
}

// Тест урока: до 8 текстовых вопросов, сначала те, что ещё не встречались, и до двух расчётных задач
const TEST_TEXT = 8;
export const testSize = (m) => Math.min(TEST_TEXT, testQs(m).length) + Math.min(2, gensOf(m).length);
export function startModuleTest(m) {
  const { seen } = get();
  const gens = shuffle(gensOf(m)).slice(0, 2).map((i) => genId(i, newSeed()));
  const text = shuffle(testQs(m)).sort((a, b) => (seen[a] || 0) - (seen[b] || 0)).slice(0, TEST_TEXT);
  startRun({ kind: "module", m, ids: [...shuffle(text), ...gens], fb: "now", back: `#/m/${m}` });
}

// Прочитанные уроки. Если вопросов в них мало, добавляем ближайшие следующие
const readFirst = (mods, n) => {
  const { lessons } = get();
  const out = mods.filter((m) => lessons[m]?.read);
  for (const m of mods) {
    if (out.length && out.flatMap(testQs).length >= n) break;
    if (!out.includes(m)) out.push(m);
  }
  return out;
};

// Поровну по модулям темы: сначала те, что реже встречались
function sample(mods, n, { calc = 0.35, filter = "all" } = {}) {
  const s = get();
  const gens = shuffle(mods.flatMap(gensOf));
  let text = shuffle(mods.flatMap(testQs));
  if (filter === "new") text = text.filter((id) => !s.seen[id]);
  else text.sort((a, b) => (s.seen[a] || 0) - (s.seen[b] || 0));
  let g = gens.length ? Math.round(n * calc) : 0;
  if (text.length < n - g) g = gens.length ? n - text.length : 0;
  const out = text.slice(0, n - g);
  for (let i = 0; i < g; i++) out.push(genId(gens[i % gens.length], newSeed()));
  return shuffle(out);
}

export const topicTestSize = (t) => Math.min(30, Math.max(20, t.n * 2));
export function startTopicTest(code) {
  const t = TOPIC[code];
  const n = topicTestSize(t);
  startRun({ kind: "topic", topic: code, ids: sample(t.ids, n), fb: "end", limit: n * 90, back: `#/learn/${code}` });
}

// known — брать вопросы из уроков, которые уже прочитаны
export function startTraining({ codes, n, timed, filter, known = false, kind = "train" }) {
  const ts = codes.map((c) => TOPIC[c]);
  const mods = ts.flatMap((t) => t.ids);
  let ids;
  if (filter === "wrong") {
    const s = get();
    ids = shuffle(Object.entries(s.err).filter(([, e]) => codes.includes(e.m.slice(0, 2))).map(([k]) => freshId(k))).slice(0, n);
  } else if (filter === "calc") {
    const g = shuffle(mods.flatMap(gensOf));
    ids = Array.from({ length: g.length ? n : 0 }, (_, i) => genId(g[i % g.length], newSeed()));
  } else {
    // доля темы — по весу на экзамене; у основ веса нет
    const w = (t) => (t.w ? weight(t) : 1);
    const W = ts.reduce((a, t) => a + w(t), 0);
    const parts = ts.map((t) => ({ t, x: (n * w(t)) / W }));
    parts.forEach((p) => (p.k = Math.floor(p.x)));
    let left = n - parts.reduce((a, p) => a + p.k, 0);
    [...parts].sort((a, b) => b.x - b.k - (a.x - a.k)).forEach((p) => left > 0 && (p.k++, left--));
    ids = shuffle(parts.flatMap((p) => sample(known ? readFirst(p.t.ids, p.k) : p.t.ids, p.k, { filter })));
  }
  if (!ids.length) return false;
  startRun({ kind, ids, fb: timed ? "end" : "now", limit: timed ? ids.length * 90 : 0, back: "#/practice" });
  return true;
}

// Расчёты без вариантов ответа: число вводится с клавиатуры
export function startNumeric({ codes, n, known = false }) {
  const { lessons } = get();
  const mods = codes.flatMap((c) => TOPIC[c].ids).filter((m) => !known || lessons[m]?.read);
  let g = shuffle(mods.flatMap(gensOf));
  if (!g.length) g = shuffle(ORDER.flatMap(gensOf));
  const { seen } = get();
  g.sort((a, b) => (seen[`g:${a}`] || 0) - (seen[`g:${b}`] || 0));
  startRun({ kind: "num", ids: Array.from({ length: n }, (_, i) => genId(g[i % g.length], newSeed())), fb: "now", input: true, back: "#/practice" });
}

const places = (s) => (s.split(".")[1] || "").length;
export const numPlaces = (q) => places(plainNum(q.opts[q.ok]));
const SLACK = 0.0015; // округления в промежуточных шагах
// ok — верно, sign — перепутан только знак, null — не число
export function checkNum(q, text) {
  const t = text
    .replace(/[\s\u00a0%$]/g, "")
    .replace(/−/g, "-")
    .replace(/^(-?)(?:usd|eur|gbp|jpy|chf)/i, "$1")
    .replace(/(?:bps?|usd|eur|gbp|jpy|chf|б\.?п\.?)$/i, "");
  if (!/^-?[\d.,]*\d[\d.,]*$/.test(t)) return null;
  const need = numPlaces(q);
  const wrong = q.opts.filter((_, k) => k !== q.ok).map(numOf);
  // верно, если точный ответ округляется до введённого числа и ни один неправильный вариант не ближе
  const near = (x, d) => {
    const gap = Math.abs(x - q.val);
    return gap <= 0.5000001 * 10 ** -Math.max(need, d) + Math.abs(q.val) * SLACK && !wrong.some((w) => Math.abs(x - w) < gap);
  };
  // запятая бывает и десятичной, и разделителем тысяч: подходит любое прочтение
  const L = [t.replace(",", "."), t.replace(/,/g, ""), ...(/\..*,/.test(t) ? [t.replace(/\./g, "").replace(",", ".")] : [])].map((s) => [parseFloat(s), places(s)]);
  // 0.15 вместо 15%
  const share = (x, d) => q.opts[q.ok].includes("%") && Math.abs(x) < 1 && Math.abs(q.val) > 0.5 && near(x * 100, d - 2);
  if (L.some(([x, d]) => near(x, d) || share(x, d))) return "ok";
  return L.some(([x, d]) => near(-x, d)) ? "sign" : "no";
}
export function answerNum(i, text) {
  const { run } = get();
  const q = getQ(run.ids[i]);
  const r = checkNum(q, text);
  if (r !== "ok" && r !== "no") return r;
  set({ run: { ...run, picks: { ...run.picks, [i]: { x: text.trim(), ok: r === "ok" } } } });
  record([{ id: q.id, m: q.m, ok: r === "ok" }], false, true);
  return r;
}

// Мини-пробный: темы по весам экзамена, 90 секунд на вопрос, разбор в конце
export const startMini = (n) => startTraining({ codes: TOPICS.map((t) => t.code), n, timed: true, filter: "all", kind: "mini" });

// Три темы из codes с самой низкой точностью; пока ответов мало — те, что решал реже всего
export const weakTopics = (s, codes) =>
  TOPICS.filter((t) => codes.includes(t.code))
    .map((t) => ({ t, ...accuracy(s, t.code) }))
    .sort((a, b) => (a.n >= 5 ? a.p : 0.5 + a.n / 100) - (b.n >= 5 ? b.p : 0.5 + b.n / 100))
    .slice(0, 3)
    .map((x) => x.t);

// расчётная ошибка повторяется с новыми числами
const freshId = (k) => (k.startsWith("g:") ? `${k}:${newSeed()}` : k);

export function startErrorReview() {
  const ids = dueErrors(get()).slice(0, 30).map(([k]) => freshId(k));
  if (ids.length) startRun({ kind: "review", ids, fb: "now", back: "#/review" });
}

export const nextErrorReview = (s) => dueErrors(s).length;

export function pick(i, choice) {
  const { run } = get();
  const q = getQ(run.ids[i]);
  const ok = choice === q.ok;
  set({ run: { ...run, picks: { ...run.picks, [i]: { p: choice, ok } } } });
  if (run.fb === "now") record([{ id: q.id, m: q.m, ok }], run.kind === "review");
}
export const goTo = (i) => set((s) => ({ run: { ...s.run, i } }));

// Часы идут, только пока открыта страница теста. Большой промежуток между тиками — это заблокированный
// телефон или закрытый ноутбук, из него засчитывается не больше MAX_GAP секунд.
export const MAX_GAP = 120;
export const leftOf = (run) => run.limit - (run.spent || 0);
export function tickRun(sec) {
  const { run } = get();
  if (!run || run.done) return;
  const spent = (run.spent || 0) + Math.min(sec, MAX_GAP);
  const over = run.limit > 0 && spent >= run.limit;
  set({ run: { ...run, spent: over ? run.limit : spent } }, true);
  if (over) finishRun();
}

export function finishRun() {
  let { run } = get();
  if (!run || run.done) return;
  // Тренировка с разбором сразу закончена раньше: вопросы, до которых не дошло, в итог не входят
  const did = Object.keys(run.picks);
  if (run.fb === "now" && run.kind !== "module" && did.length)
    run = { ...run, i: 0, ids: did.map((i) => run.ids[i]), picks: Object.fromEntries(did.map((i, k) => [k, run.picks[i]])) };
  const score = Object.values(run.picks).filter((p) => p.ok).length / run.ids.length;
  if (run.fb === "end") record(answered(run));
  set((s) => {
    const out = { run: { ...run, done: true, score, spent: Math.round(run.spent || 0) } };
    if (run.kind === "module") {
      const l = s.lessons[run.m] || {};
      out.lessons = { ...s.lessons, [run.m]: { ...l, read: l.read || Date.now(), tries: (l.tries || 0) + 1, best: Math.max(l.best || 0, score), passed: l.passed || (score >= PASS ? Date.now() : 0) } };
    }
    if (run.kind === "topic") out.topicTests = { ...s.topicTests, [run.topic]: { best: Math.max(s.topicTests[run.topic]?.best || 0, score), ts: Date.now() } };
    return out;
  });
}

// ---------- Пробный экзамен ----------
export const SECTION_TIME = 135 * 60;
// вопросов на тему: середина официального диапазона, 90 на сессию
export const BLUEPRINT = [
  { ET: 22, QM: 21, EC: 13, FS: 21, CF: 13 },
  { EQ: 22, FI: 22, DE: 14, AL: 14, PC: 18 },
];
// сколько из них — текстовые вопросы, которых нет в уроках и тренажёре
const RESERVED = { ET: 22, QM: 11, EC: 8, FS: 12, CF: 7, EQ: 12, FI: 14, DE: 10, AL: 7, PC: 12 };

export function buildExam(form) {
  const random = form === "R";
  const seed = random ? newSeed() : 1000 + form;
  const secs = BLUEPRINT.map((bp, si) => {
    const ids = [];
    for (const [code, n] of Object.entries(bp)) {
      const mods = TOPIC[code].ids;
      const k = RESERVED[code];
      const pool = rng(random ? seed + si : 77).shuffle(mods.flatMap(mockQs));
      // варианты 1–3 берут непересекающиеся части запаса
      const text = random ? pool.slice(0, k) : pool.slice((form - 1) * k, form * k);
      const gens = rng(seed + 5).shuffle(mods.flatMap(gensOf));
      const need = n - text.length;
      for (let i = 0; i < need; i++) text.push(genId(gens[i % gens.length], seed * 101 + i * 17 + si));
      ids.push(...rng(seed + n).shuffle(text));
    }
    return ids;
  });
  return { form, ids: secs.flat() };
}

export function startExam(form) {
  const { ids } = buildExam(form);
  set({ exam: { form, ids, ans: {}, flag: {}, i: 0, sec: 1, left: SECTION_TIME, phase: "run" } });
  location.hash = "#/exam";
}

export function tickExam(sec) {
  const { exam } = get();
  if (exam?.phase !== "run") return;
  const left = exam.left - Math.min(sec, MAX_GAP);
  if (left > 0) set({ exam: { ...exam, left } }, true);
  else endSection();
}

export function endSection() {
  const { exam } = get();
  if (!exam) return;
  if (exam.sec === 1) set({ exam: { ...exam, phase: "break", left: SECTION_TIME } });
  else finishExam();
}

export function finishExam() {
  const { exam } = get();
  if (!exam) return;
  const res = exam.ids.map((id, i) => {
    const q = getQ(id);
    return { id, m: q.m, ok: exam.ans[i] === q.ok, skip: exam.ans[i] === undefined };
  });
  const topics = {};
  for (const r of res) {
    const c = r.m.slice(0, 2);
    topics[c] ||= [0, 0];
    topics[c][1]++;
    if (r.ok) topics[c][0]++;
  }
  record(res.filter((r) => !r.skip));
  const out = { form: exam.form, ids: exam.ids, ans: exam.ans, flag: exam.flag, ts: Date.now(), ok: res.filter((r) => r.ok).length, topics };
  set((s) => ({ exam: null, exams: [...s.exams, out].slice(-12) }));
  location.hash = `#/result/${get().exams.length - 1}`;
}

export { getQ, optionOrder, errKey };
