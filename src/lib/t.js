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

// Неразрывные пробелы: «5 000 USD» остаётся в одной строке, тире не начинает новую
const NB = "\u00a0";
export const nb = (s) =>
  s
    .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NB}`)
    .replace(/(\d) (?=(?:млн|млрд|тыс\.)(?![а-яё]))/g, /* raw */ `$1${NB}`)
    .replace(/(\d|млн|млрд|тыс\.) (?=(?:USD|EUR|GBP|JPY|CHF)(?![A-Z]))/g, /* raw */ `$1${NB}`)
    .replace(/(USD|EUR|GBP|JPY|CHF) (?=\d)/g, `$1${NB}`)
    .replace(/ — /g, `${NB}— `);
// Числа в вариантах ответа: «1 299,86 USD» → 1299.86. 1,000 — тысяча, 9,8 и 0,907 — дроби
export const NUM = /[−-]?(?:(?:USD|EUR|GBP|JPY|CHF)\s)?[−-]?\d(?:[\d.,\s]*\d)?/g;
export const plainNum = (s) => {
  const n = (s.match(NUM) || [""])[0];
  return (/[−-]/.test(n) ? "-" : "") + n.replace(/[^\d.,]/g, "").replace(/^0,/, "0.").replace(/,(?!\d{3}(?!\d))/g, ".").replace(/,/g, "");
};
export const numOf = (s) => parseFloat(plainNum(s));

// В объяснении из одних чисел переводить нечего, но запись другая: 0,25 → 0.25, 1 000 → 1,000 и 5 USD → USD 5.
// Условия и варианты вопросов программы уже написаны по-английски, их не трогаем.
const enNum = (s) =>
  s
    .replace(/(\d),(?=\d)/g, "$1.")
    .replace(/(\d)[ \u00a0](?=\d{3}(?!\d))/g, "$1,")
    .replace(/([−-]?\d[\d.,]*) (USD|EUR|GBP|JPY|CHF)(?![A-Z/])/g, (_, n, cur) => (/^\d/.test(n) ? `${cur} ${n}` : `−${cur} ${n.slice(1)}`));
// $30\times6=180$ USD → $30\times6=\text{USD }180$
const enSum = (s) => s.replace(/=([\d.,]+)\$ (USD|EUR|GBP|JPY|CHF)(?![A-Z/])/g, "=\\text{$2 }$1$$");
const enNums = (l, own) => (own || /^(>|\||=>)/.test(l) ? enSum(l).split(/(\$[^$]*\$)/).map((p, i) => (i % 2 ? p : enNum(p))).join("") : l);
// Перевод текста уроков построчно
export const trText = (text) => {
  let own = false; // в основах и уроках об экзамене вопросы написаны по-русски
  return text
    .split("\n")
    .map((l) => {
      if (l.startsWith("@@ ")) own = /^@@ (ST|EX)/.test(l);
      return CY.test(l) ? dict.get(hash(l.trimEnd())) || l : enNums(l, own && !l.startsWith("#="));
    })
    .join("\n");
};

export async function loadDict() {
  if (!EN) return;
  document.documentElement.lang = "en";
  const [ui, lessons] = await Promise.all([import("../i18n/en.txt?raw"), import("./content-en.js")]);
  addDict(ui.default, true);
  lessons.texts.forEach((t) => addDict(t));
}
