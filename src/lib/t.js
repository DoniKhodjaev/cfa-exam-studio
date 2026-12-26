// Язык интерфейса. Русские строки в src/ при сборке заменяются на __t("ключ", "строка", …)
// (scripts/i18n-plugin.mjs), переводы лежат в src/i18n/en.txt и content/en/*.txt.
const read = () => {
  try {
    return JSON.parse(localStorage.getItem("cfa1:state")).settings.lang === "en" ? "en" : "ru";
  } catch {
    return "ru";
  }
};
export const LANG = typeof localStorage === "undefined" ? "ru" : read();
export const EN = LANG === "en";
export const LOCALE = EN ? "en-GB" : "ru-RU";

const dict = new Map();
export const addDict = (text, ui) => {
  for (const l of text.split("\n")) {
    const k = l.indexOf("|");
    if (k > 0) dict.set(l.slice(0, k), ui ? l.slice(k + 1).replace(/\\n/g, "\n") : l.slice(k + 1));
  }
};
const fill = (s, a) => (a.length ? s.replace(/‹(\d+)›/g, (_, i) => a[+i]) : s);
export const __t = (key, ru, ...a) => fill((EN && dict.get(key)) || ru, a);

export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 60466176).toString(36).padStart(5, "0");
}
const CY = /[А-Яа-яЁё]/;
// В объяснении из одних чисел переводить нечего, но запись другая: 0,25 → 0.25 и 1 000 → 1,000.
// Условия и варианты вопросов уже написаны по-английски, их не трогаем.
const enNums = (l) =>
  /^(>|\|)/.test(l) ? l.split(/(\$[^$]*\$)/).map((p, i) => (i % 2 ? p : p.replace(/(\d),(?=\d)/g, "$1.").replace(/(\d)[ \u00a0](?=\d{3}(?!\d))/g, "$1,"))).join("") : l;
// Перевод текста уроков построчно
export const trText = (text) =>
  text
    .split("\n")
    .map((l) => (CY.test(l) ? dict.get(hash(l.trimEnd())) || l : enNums(l)))
    .join("\n");

export async function loadDict() {
  if (!EN) return;
  document.documentElement.lang = "en";
  const [ui, lessons] = await Promise.all([import("../i18n/en.txt?raw"), import("./content-en.js")]);
  addDict(ui.default, true);
  lessons.texts.forEach((t) => addDict(t));
}
