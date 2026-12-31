// Карточки из формул и терминов прочитанных уроков, интервальное повторение.
import { MODULES, ORDER, BASICS } from "./content.js";
import { get, set, dayKey, addDays } from "./store.js";

const STEPS = [0, 1, 3, 7, 14, 30, 60];

const ALL = {};
for (const id of [...BASICS.ids, ...ORDER]) {
  const m = MODULES[id];
  m.formulas.forEach((f) => (ALL[`f:${id}:${f.key || f.name}`] = { id: `f:${id}:${f.key || f.name}`, kind: "f", m: id, front: f.name, back: f }));
  m.terms.forEach((t) => (ALL[`t:${id}:${t.en}`] = { id: `t:${id}:${t.en}`, kind: "t", m: id, front: t.en, back: t }));
}
const LIST = Object.values(ALL);
export const card = (id) => ALL[id];
export const CARD_COUNT = LIST.length;

export function dueCards(s) {
  const today = dayKey();
  const due = [];
  const fresh = [];
  for (const c of LIST) {
    if (!s.lessons[c.m]?.read) continue;
    const x = s.cards[c.id];
    if (!x) fresh.push(c.id);
    else if (x.due <= today) due.push(c.id);
  }
  const room = Math.max(0, s.settings.newCards - (s.cardLog[today] || 0));
  return [...due, ...fresh.slice(0, room)];
}

// g: 0 — не помню, 1 — с трудом, 2 — помню
export function grade(id, g) {
  const s = get();
  const today = dayKey();
  const x = s.cards[id];
  const b = g === 0 ? 0 : g === 1 ? Math.max(1, x?.b || 1) : Math.min(STEPS.length - 1, (x?.b || 0) + (x ? 1 : 2));
  set({
    active: today,
    cards: { ...s.cards, [id]: { b, due: addDays(today, STEPS[b]) } },
    cardLog: x ? s.cardLog : { [today]: (s.cardLog[today] || 0) + 1 },
  });
}
