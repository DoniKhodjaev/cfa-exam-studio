import { useSyncExternalStore } from "react";
import { LANG } from "./t.js";

const KEY = "cfa1:state";
const AI_KEY = "cfa1:aikey";

const initial = {
  v: 1,
  settings: { exam: "2027-08-15", start: "2027-01-04", theme: "auto", newCards: 15, view: "steps", lang: "ru", model: "claude-sonnet-5-6", basics: null }, // basics: проходить ли основы, null — ещё не решил
  lessons: {}, // QM1: { read, best, passed, tries }
  hist: [], // последние 4000 ответов: [время, модуль, 1|0]
  days: {}, // день: сколько ответов, за всё время
  seen: {}, // id вопроса: сколько раз отвечал
  err: {}, // ключ: { m, seed, step, due, n, tag, ts }
  cards: {}, // id: { b, due }
  cardLog: {}, // день: сколько новых
  run: null, // текущая тренировка
  exam: null, // текущий пробный
  exams: [], // завершённые пробные
  topicTests: {}, // QM: { best, ts }
  bank: {}, // разбор: { best, ts }
  videos: {}, // id ролика: { m, t, d, done, ts }
  marks: [], // закладки в видео: { v, m, t, note, ts }
  todo: {}, // сделанные дела до экзамена: "2027-08:register"
  active: "", // последний день занятий
  pid: "", // общий номер прогресса: по нему напоминание узнаёт о занятии на другом устройстве
};

// причины ошибок раньше хранились русским текстом
const OLD_TAGS = { topic: /* raw */ "Не знал тему", formula: /* raw */ "Перепутал формулу", read: /* raw */ "Невнимательно прочитал", calc: /* raw */ "Ошибся в счёте", guess: /* raw */ "Угадывал" };
// термины, которые переименовали: карточка сохраняет прогресс
const RENAMED = { "t:ET6:Independent practice": "t:ET6:Independent business" };
function upgrade(raw) {
  const err = { ...raw.err };
  for (const [k, e] of Object.entries(err)) {
    const id = Object.keys(OLD_TAGS).find((x) => OLD_TAGS[x] === e.tag);
    if (id) err[k] = { ...e, tag: id };
  }
  const out = { ...initial, ...raw, err, settings: { ...initial.settings, ...raw.settings } };
  // поле неожиданного типа (файл правили руками) уронило бы страницы: берём пустое
  for (const k in initial) if (initial[k] !== null && kind(out[k]) !== kind(initial[k])) out[k] = initial[k];
  for (const [was, now] of Object.entries(RENAMED))
    if (out.cards[was]) {
      const { [was]: card, ...rest } = out.cards;
      out.cards = { [now]: card, ...rest };
    }
  if (!out.run?.ids || !out.run.picks) out.run = null;
  if (!out.exam?.ids || !out.exam.ans) out.exam = null;
  // раньше ответы по дням отдельно не считались
  if (!raw.days) {
    out.days = {};
    for (const [ts] of out.hist) addDay(out.days, dayKey(new Date(ts)), 1);
  }
  return out;
}
const kind = (x) => (Array.isArray(x) ? "list" : x === null ? "null" : typeof x);
const addDay = (days, d, n) => (days[d] = (days[d] || 0) + n);

function parse(text) {
  try {
    const raw = JSON.parse(text);
    if (raw?.v === 1) return upgrade(raw);
  } catch {
    /* пусто или испорчено — начинаем заново */
  }
  return initial;
}

// ---------- Сохранение ----------
// Сайт бывает открыт в двух окнах, а копия на диске одна. Поэтому перед записью и по событию storage
// забираем чужие изменения, а поверх кладём только то, что изменили здесь
const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // хранилище недоступно
  }
};
let text = read(); // что лежит на диске
let state = parse(text);
let base = state; // state в тот момент, когда он совпадал с диском
const own = new Set(); // поля, изменённые здесь после этого
if (text && state === initial) {
  // не прочиталось: исходный текст ещё может пригодиться
  try {
    localStorage.setItem(KEY + ":bad", text);
  } catch {
    /* места нет */
  }
}

const subs = new Set();
const tell = () => subs.forEach((f) => f());
let timer = null;
let due = 0;
let failed = false;
let asked = false;

function pull() {
  const now = read();
  if (!now || now === text) return;
  const disk = parse(now);
  if (disk === initial) return;
  // ход часов уступает: если там тест изменился, берём его оттуда
  const mine = Object.keys(state).filter((k) => state[k] !== base[k] && (own.has(k) || JSON.stringify(base[k]) === JSON.stringify(disk[k])));
  state = { ...disk, ...Object.fromEntries(mine.map((k) => [k, state[k]])) };
  base = disk;
  text = now;
  tell();
}
function flush() {
  clearTimeout(timer);
  timer = null;
  pull();
  if (state === base) return;
  const was = failed;
  try {
    const next = JSON.stringify(state);
    localStorage.setItem(KEY, next);
    text = next;
    base = state;
    own.clear();
    failed = false;
  } catch {
    failed = true;
  }
  if (failed !== was) tell();
  // когда на диске мало места, браузер может удалить данные сайта; просим этого не делать
  if (!asked && state.hist.length > 100) {
    asked = true;
    navigator.storage?.persist?.().catch(() => {});
  }
}
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => document.hidden && flush());
  window.addEventListener("storage", (ev) => ev.key === KEY && pull());
  window.addEventListener("pageshow", pull); // вернулись кнопкой «Назад»: страница могла устареть
}

export const get = () => state;
// idle — ход часов: пишем на диск раз в 10 секунд, а не при каждом тике
export function set(patch, idle = false) {
  const p = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...p };
  if (!idle) Object.keys(p).forEach((k) => own.add(k));
  tell();
  const at = Date.now() + (idle ? 10000 : 250);
  if (timer && due <= at) return;
  clearTimeout(timer);
  due = at;
  timer = setTimeout(flush, at - Date.now());
}
export const subscribe = (f) => (subs.add(f), () => subs.delete(f));
export const useStore = () => useSyncExternalStore(subscribe, get);
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => failed);
export const setSettings = (p) => set((s) => ({ settings: { ...s.settings, ...p } }));
export const setTodo = (key, on) => set((s) => ({ todo: { ...s.todo, [key]: on } }));
// Тексты переводятся при загрузке, поэтому смена языка перезагружает страницу.
// Сравниваем с языком страницы: настройку могли сменить в другом окне
export function setLang(lang) {
  if (lang !== state.settings.lang) {
    setSettings({ lang });
    flush();
  }
  if (lang !== LANG) location.reload();
}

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
export const TAGS = [
  ["topic", "Не знал тему"],
  ["formula", "Перепутал формулу"],
  ["read", "Невнимательно прочитал"],
  ["calc", "Ошибся в счёте"],
  ["guess", "Угадывал"],
];
export const errKey = (id) => (id.startsWith("g:") ? id.split(":").slice(0, 2).join(":") : id);

// list: [{ id, m, ok }], review — ответ дан при повторении ошибок, num — ответ числом без вариантов
export function record(list, review = false, num = false) {
  if (!list.length) return;
  set((s) => {
    const now = Date.now();
    const today = dayKey();
    const hist = [...s.hist];
    const seen = { ...s.seen };
    const err = { ...s.err };
    for (const { id, m, ok } of list) {
      hist.push(num ? [now, m, ok ? 1 : 0, 1] : [now, m, ok ? 1 : 0]);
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
    const days = { ...s.days };
    addDay(days, today, list.length);
    return { hist: hist.slice(-4000), days, seen, err, active: today };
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

// ---------- Видео ----------
export function saveVideo(id, m, t, d, done) {
  set((s) => {
    const o = s.videos[id] || {};
    return {
      videos: { ...s.videos, [id]: { m, t: Math.round(t), d: Math.round(d || o.d || 0), done: o.done || !!done, ts: Date.now() } },
      ...(t > 60 && { active: dayKey() }),
    };
  });
}
export const setWatched = (id, m, done) => set((s) => ({ videos: { ...s.videos, [id]: { ...s.videos[id], m, t: s.videos[id]?.t || 0, done, ts: Date.now() } }, active: dayKey() }));
export const addMark = (v, m, t) => set((s) => ({ marks: [...s.marks, { v, m, t: Math.floor(t), note: "", ts: Date.now() }] }));
export const noteMark = (ts, note) => set((s) => ({ marks: s.marks.map((x) => (x.ts === ts ? { ...x, note } : x)) }));
export const dropMark = (ts) => set((s) => ({ marks: s.marks.filter((x) => x.ts !== ts) }));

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
const replace = (s) => (set(s), flush());
// Возвращает функцию отмены
export function importData(file) {
  const x = JSON.parse(file);
  if (x?.app !== "cfa-exam-studio" || x.state?.v !== 1) throw new Error("Это не файл CFA Level I Studio");
  const old = state;
  const s = upgrade(x.state);
  // язык остаётся тем, что выбран на этом устройстве
  replace({ ...s, settings: { ...s.settings, lang: old.settings.lang } });
  return () => replace(old);
}
export function resetAll() {
  replace({ ...initial, settings: { ...initial.settings, lang: state.settings.lang } });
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
