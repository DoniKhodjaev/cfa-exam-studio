// node scripts/i18n.mjs            — проверить, что переведено всё (выход 1, если нет)
// node scripts/i18n.mjs ui         — напечатать непереведённые строки интерфейса: ключ|строка
// node scripts/i18n.mjs content F  — напечатать непереведённые строки файла content/F
// node scripts/i18n.mjs add F T    — T: переводы строк content/F по порядку; дописать в content/en/
//                                    F может указывать на один урок: 01-quant.txt:QM2
// node scripts/i18n.mjs prune      — убрать переводы строк, которых больше нет
import { readFileSync, existsSync, readdirSync, appendFileSync, writeFileSync } from "node:fs";
import { transformSync } from "@babel/core";
import plugin from "./i18n-plugin.mjs";
import { hash } from "../src/lib/t.js";

const files = (dir, ext) => readdirSync(dir, { recursive: true }).map((f) => `${dir}/${f}`.replace(/\\/g, "/")).filter((f) => ext.test(f));
const CY = /[А-Яа-яЁё]/;
// «content/01-quant.txt:QM2» → файл и урок
const part = (f) => f.match(/^(.+?\.txt)(?::([A-Z]{2}\d+))?$/).slice(1);
const dict = (f) => new Map(existsSync(f) ? readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => [l.slice(0, l.indexOf("|")), l.slice(l.indexOf("|") + 1)]) : []);
export const enFile = (f) => "content/en/" + part(f)[0].replace(/^content\//, "").replace(/\//g, "-");

export function uiStrings() {
  const out = new Map();
  for (const f of files("src", /\.jsx?$/)) {
    if (f.endsWith("lib/t.js")) continue;
    transformSync(readFileSync(f, "utf8"), {
      filename: f, babelrc: false, configFile: false, code: false,
      parserOpts: { plugins: ["jsx"], sourceType: "module" },
      plugins: [plugin((k, s) => {
        if (out.has(k) && out.get(k).s !== s) throw new Error(`Ключ ${k} совпал у двух строк`);
        out.set(k, { s, f });
      })],
    });
  }
  return out;
}
// Заголовок модуля «@@ QM1 | English | Русский | минуты» уже содержит оба языка
const MODULE = /^@@ [A-Z]{2}\d+ \|/;
export const cyLines = (f) => {
  const [file, id] = part(f);
  const lines = readFileSync(file, "utf8").split("\n").map((l) => l.trimEnd());
  const from = id ? lines.findIndex((l) => l === `@@ ${id}` || l.startsWith(`@@ ${id} |`)) : 0;
  if (from < 0) throw new Error(`Урока ${id} нет в ${file}`);
  const to = id ? lines.findIndex((l, i) => i > from && l.startsWith("@@ ")) : -1;
  return [...new Set(lines.slice(from, to < 0 ? undefined : to).filter((l) => CY.test(l) && !MODULE.test(l)))];
};
export const contentFiles = () => files("content", /\.txt$/).filter((f) => !f.startsWith("content/en/")).sort();

// Числа перевода должны совпасть с числами оригинала
const nums = (s) => (CY.test(s) ? s.replace(/(\d),(\d)/g, "$1.$2") : s).replace(/(\d)[\u00a0 ](?=\d{3}(?!\d))/g, "$1").replace(/(\d),(?=\d{3}(?!\d))/g, "$1").replace(/(\d),(\d)/g, "$1.$2").match(/\d+(\.\d+)?/g)?.sort().join(" ") || "";
const shape = (s) => (s.match(/^(@@|%%|%\+|##|>>|!!|KK|\?\?|=>|-|\d+\.|\||>|\?!?|\*(?!\*))\s?/)?.[1] || "") + "#" + (s.startsWith("|") ? s.replace(/\$[^$]*\$/g, "").split("|").length : "") + "#" + (s.split(" :: ").length);

const [cmd, a, b] = process.argv.slice(2);
if (cmd === "ui") {
  const d = dict("src/i18n/en.txt");
  let last = "";
  for (const [k, { s, f }] of uiStrings()) if (!d.has(k)) {
    if (f !== last) console.log("# " + (last = f));
    console.log(`${k}|${s.replace(/\n/g, "\\n")}`);
  }
} else if (cmd === "content") {
  const d = dict(enFile(a));
  cyLines(a).filter((l) => !d.has(hash(l))).forEach((l) => console.log(l));
} else if (cmd === "add") {
  const d = dict(enFile(a));
  const src = cyLines(a).filter((l) => !d.has(hash(l)));
  const tr = readFileSync(b, "utf8").split("\n").map((l) => l.trimEnd()).filter(Boolean);
  let bad = 0;
  tr.forEach((t, i) => {
    const s = src[i];
    if (!s) return console.log("лишняя строка", t.slice(0, 80)), bad++;
    if (shape(s) !== shape(t)) return console.log(`НЕ ТА СТРОКА ${i + 1}\n  ${s.slice(0, 120)}\n  ${t.slice(0, 120)}`), bad++;
    if (nums(s) !== nums(t)) console.log(`числа ${i + 1}: [${nums(s)}] / [${nums(t)}]\n  ${t.slice(0, 160)}`);
    if (CY.test(t)) console.log(`кириллица ${i + 1}: ${t.slice(0, 120)}`);
  });
  if (bad) process.exit(1);
  appendFileSync(enFile(a), tr.map((t, i) => `${hash(src[i])}|${t}\n`).join(""));
  console.log(`${a}: добавлено ${tr.length}, осталось ${src.length - tr.length}`);
} else if (cmd === "prune") {
  for (const f of contentFiles()) {
    const keys = new Set(cyLines(f).map(hash));
    if (!existsSync(enFile(f))) continue;
    const old = readFileSync(enFile(f), "utf8").split("\n").filter(Boolean);
    const left = old.filter((l) => keys.has(l.slice(0, l.indexOf("|"))));
    if (left.length === old.length) continue;
    writeFileSync(enFile(f), left.join("\n") + "\n");
    console.log(`${enFile(f)}: убрано ${old.length - left.length}`);
  }
} else if (process.argv[1].endsWith("i18n.mjs")) {
  const d = dict("src/i18n/en.txt");
  const ui = [...uiStrings()].filter(([k]) => !d.has(k));
  let left = 0;
  const strict = process.argv.includes("--strict");
  // Все словари на сайте складываются в один, поэтому ключ не должен совпасть у разных строк
  const keys = new Map([...uiStrings()].map(([k, { s }]) => [k, s]));
  for (const f of contentFiles()) for (const l of cyLines(f)) {
    const k = hash(l);
    if (keys.has(k) && keys.get(k) !== l) {
      console.log(`Ключ ${k} совпал: «${keys.get(k)}» и «${l}». Измени одну из строк`);
      if (strict) process.exit(1);
    }
    keys.set(k, l);
  }
  for (const f of contentFiles()) {
    const e = dict(enFile(f));
    const n = cyLines(f).filter((l) => !e.has(hash(l))).length;
    left += n;
    if (n) console.log(`${f}: без перевода ${n}`);
  }
  if (ui.length) console.log(`Интерфейс: без перевода ${ui.length}, например «${ui[0][1].s}» (${ui[0][1].f})`);
  if (!ui.length && !left) console.log("Перевод полный");
  if (strict && (ui.length || left)) process.exit(1);
}
