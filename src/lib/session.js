// Наборы вопросов: тест урока, тест темы, тренажёр, повторение, пробный экзамен.
import { MODULES, TOPICS, TOPIC, testQs, mockQs, gensOf, genId, newSeed, getQ, optionOrder } from "./content.js";
import { rng } from "./generators.js";
import { set, get, record, dueErrors, PASS, errKey } from "./store.js";

const shuffle = (a, seed = newSeed()) => rng(seed).shuffle(a);

function startRun(run) {
  set({ run: { seed: newSeed(), i: 0, picks: {}, started: Date.now(), done: false, ...run } });
  location.hash = "#/run";
}

// Тест урока: до 8 текстовых вопросов, сначала те, что ещё не встречались, и до двух расчётных задач
const TEST_TEXT = 8;
export const testSize = (m) => Math.min(TEST_TEXT, testQs(m).length) + Math.min(2, gensOf(m).length);
export function startModuleTest(m) {
  const { seen } = get();
  const gens = shuffle(gensOf(m)).slice(0, 2).map((i) => genId(i, newSeed()));
  const text = shuffle(testQs(m)).sort((a, b) => (seen[a] || 0) - (seen[b] || 0)).slice(0, TEST_TEXT);
  startRun({ kind: "module", m, title: `Тест: ${MODULES[m].ru}`, ids: [...shuffle(text), ...gens], fb: "now", back: `#/m/${m}` });
}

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

export function startTopicTest(code) {
  const t = TOPIC[code];
  const n = Math.min(30, Math.max(20, t.n * 2));
  startRun({ kind: "topic", topic: code, title: `Тест темы: ${t.ru}`, ids: sample(t.ids, n), fb: "end", limit: n * 90, back: `#/learn/${code}` });
}

export function startTraining({ codes, n, timed, filter }) {
  const mods = TOPICS.filter((t) => codes.includes(t.code)).flatMap((t) => t.ids);
  let ids;
  if (filter === "wrong") {
    const s = get();
    ids = shuffle(Object.entries(s.err).filter(([, e]) => codes.includes(e.m.slice(0, 2))).map(([k]) => freshId(k))).slice(0, n);
  } else if (filter === "calc") {
    const g = shuffle(mods.flatMap(gensOf));
    ids = Array.from({ length: g.length ? n : 0 }, (_, i) => genId(g[i % g.length], newSeed()));
  } else {
    // доля темы — по весу на экзамене
    const ts = TOPICS.filter((t) => codes.includes(t.code));
    const W = ts.reduce((a, t) => a + t.w[0] + t.w[1], 0);
    const parts = ts.map((t) => ({ t, x: (n * (t.w[0] + t.w[1])) / W }));
    parts.forEach((p) => (p.k = Math.floor(p.x)));
    let left = n - parts.reduce((a, p) => a + p.k, 0);
    [...parts].sort((a, b) => b.x - b.k - (a.x - a.k)).forEach((p) => left > 0 && (p.k++, left--));
    ids = shuffle(parts.flatMap((p) => sample(p.t.ids, p.k, { filter })));
  }
  if (!ids.length) return false;
  startRun({ kind: "train", title: "Тренировка", ids, fb: timed ? "end" : "now", limit: timed ? ids.length * 90 : 0, back: "#/practice" });
  return true;
}

// расчётная ошибка повторяется с новыми числами
const freshId = (k) => (k.startsWith("g:") ? `${k}:${newSeed()}` : k);

export function startErrorReview() {
  const ids = dueErrors(get()).slice(0, 30).map(([k]) => freshId(k));
  if (ids.length) startRun({ kind: "review", title: "Повторение ошибок", ids, fb: "now", back: "#/review" });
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

export function finishRun() {
  const { run } = get();
  if (!run || run.done) return;
  const res = run.ids.map((id, i) => ({ id, m: getQ(id).m, ok: !!run.picks[i]?.ok }));
  const score = res.filter((r) => r.ok).length / res.length;
  if (run.fb === "end") record(res);
  set((s) => {
    const out = { run: { ...run, done: true, score, spent: Math.round((Date.now() - run.started) / 1000) } };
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
  set({ exam: { form, ids, ans: {}, flag: {}, i: 0, sec: 1, left: SECTION_TIME, phase: "run", started: Date.now() } });
  location.hash = "#/exam";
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
  record(res);
  const out = { form: exam.form, ids: exam.ids, ans: exam.ans, flag: exam.flag, ts: Date.now(), ok: res.filter((r) => r.ok).length, topics };
  set((s) => ({ exam: null, exams: [...s.exams, out].slice(-12) }));
  location.hash = `#/result/${get().exams.length - 1}`;
}

export { getQ, optionOrder, errKey };
