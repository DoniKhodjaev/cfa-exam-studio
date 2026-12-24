import { useSyncExternalStore } from "react";

const KEY = "cfa1:state";
const AI_KEY = "cfa1:aikey";

const initial = {
  v: 1,
  settings: { exam: "2027-08-15", start: "2027-01-04", theme: "auto", newCards: 15, view: "steps", model: "claude-sonnet-5-6" },
  lessons: {}, // QM1: { read, best, passed, tries }
  hist: [], // [время, модуль, 1|0]
  seen: {}, // id вопроса: сколько раз отвечал
  err: {}, // ключ: { m, seed, step, due, n, tag, ts }
  cards: {}, // id: { b, due }
  cardLog: {}, // день: сколько новых
  run: null, // текущая тренировка
  exam: null, // текущий пробный
  exams: [], // завершённые пробные
  topicTests: {}, // QM: { best, ts }
  bank: {}, // разбор: { best, ts }
  active: "", // последний день занятий
  pid: "", // общий номер прогресса: по нему напоминание узнаёт о занятии на другом устройстве
};

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && raw.v === 1) return { ...initial, ...raw, settings: { ...initial.settings, ...raw.settings } };
  } catch {
    /* пусто или испорчено — начинаем заново */
  }
  return initial;
}

let state = load();
const subs = new Set();
let timer = null;
export let saveFailed = false;

function flush() {
  clearTimeout(timer);
  timer = null;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveFailed = false;
  } catch {
    saveFailed = true;
  }
}
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => document.hidden && flush());
  // другая вкладка изменила прогресс
  window.addEventListener("storage", (ev) => {
    if (ev.key === KEY && !timer) {
      state = load();
      subs.forEach((f) => f());
    }
  });
}

export const get = () => state;
export function set(patch) {
  state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) };
  subs.forEach((f) => f());
  if (!timer) timer = setTimeout(flush, 250);
}
export const subscribe = (f) => (subs.add(f), () => subs.delete(f));
export const useStore = () => useSyncExternalStore(subscribe, get);
export const setSettings = (p) => set((s) => ({ settings: { ...s.settings, ...p } }));

// Даты по местному времени
const p2 = (n) => String(n).padStart(2, "0");
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const parseDay = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s, n) => {
  const d = parseDay(s);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};
export const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 864e5);

// ---------- Ответы и журнал ошибок ----------
export const ERR_STEPS = [1, 3, 7, 21];
export const TAGS = ["Не знал тему", "Перепутал формулу", "Невнимательно прочитал", "Ошибся в счёте", "Угадывал"];
export const errKey = (id) => (id.startsWith("g:") ? id.split(":").slice(0, 2).join(":") : id);

// list: [{ id, m, ok }], review — ответ дан при повторении ошибок
export function record(list, review = false) {
  set((s) => {
    const now = Date.now();
    const today = dayKey();
    const hist = [...s.hist];
    const seen = { ...s.seen };
    const err = { ...s.err };
    for (const { id, m, ok } of list) {
      hist.push([now, m, ok ? 1 : 0]);
      const k = errKey(id);
      seen[k] = (seen[k] || 0) + 1;
      if (!ok) {
        err[k] = { m, seed: id.startsWith("g:") ? +id.split(":")[2] : undefined, step: 0, due: addDays(today, ERR_STEPS[0]), n: (err[k]?.n || 0) + 1, tag: err[k]?.tag, ts: now };
      } else if (review && err[k]) {
        const step = err[k].step + 1;
        if (step >= ERR_STEPS.length) delete err[k];
        else err[k] = { ...err[k], step, due: addDays(today, ERR_STEPS[step]) };
      }
    }
    return { hist: hist.slice(-4000), seen, err, active: today };
  });
}
export const setTag = (id, tag) =>
  set((s) => {
    const k = errKey(id);
    return s.err[k] ? { err: { ...s.err, [k]: { ...s.err[k], tag } } } : {};
  });
export const dueErrors = (s) => {
  const t = dayKey();
  return Object.entries(s.err).filter(([, e]) => e.due <= t).sort((a, b) => (a[1].due < b[1].due ? -1 : 1));
};

// Точность по теме: последние 60 ответов
export function accuracy(s, code) {
  let n = 0, ok = 0;
  for (let i = s.hist.length - 1; i >= 0 && n < 60; i--) {
    if (s.hist[i][1].slice(0, 2) !== code) continue;
    n++;
    ok += s.hist[i][2];
  }
  return { n, ok, p: n ? ok / n : null };
}

export const PASS = 0.7;
export const moduleState = (s, id) => {
  const l = s.lessons[id];
  if (!l) return "new";
  if (l.passed) return "passed";
  return l.read ? "read" : "open";
};

// ---------- Перенос данных ----------
export const ensurePid = () => {
  if (!state.pid) set({ pid: crypto.randomUUID() });
  return state.pid;
};
export function exportData() {
  ensurePid();
  return JSON.stringify({ app: "cfa-exam-studio", saved: new Date().toISOString(), state });
}
export function importData(text) {
  const x = JSON.parse(text);
  if (x?.app !== "cfa-exam-studio" || x.state?.v !== 1) throw new Error("Это не файл CFA Level I Studio");
  state = { ...initial, ...x.state, settings: { ...initial.settings, ...x.state.settings } };
  subs.forEach((f) => f());
  flush();
}
export function resetAll() {
  state = initial;
  subs.forEach((f) => f());
  flush();
}

// Ключ Anthropic хранится отдельно и в выгрузку не попадает
export const getAiKey = () => {
  try {
    return localStorage.getItem(AI_KEY) || "";
  } catch {
    return "";
  }
};
export const setAiKey = (k) => {
  try {
    k ? localStorage.setItem(AI_KEY, k) : localStorage.removeItem(AI_KEY);
  } catch {
    /* хранилище недоступно */
  }
};
