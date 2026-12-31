import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { loadApp } from "./app.mjs";

let app, C;
before(async () => {
  app = await loadApp({ lang: "en" });
  C = await app.lib("content");
  await Promise.all(Object.keys(C.MODULES).map(C.loadTheory)); // теория лежит в отдельных файлах
});
after(() => app.close());

// все тексты уроков и разборов вместе с местом, где они лежат
function* strings(x, path = "") {
  if (typeof x === "string") yield [path, x];
  else if (x?.t === "math") yield [`${path}.tex`, x.s];
  else if (x && typeof x === "object") for (const k of Object.keys(x)) if (k !== "checks" && k !== "key") yield* strings(x[k], `${path}.${k}`);
}
const all = () => [...strings(C.MODULES), ...strings(C.BANK, "bank")];

test("в английской версии есть теория всех уроков", () => {
  for (const [id, m] of Object.entries(C.MODULES)) assert.ok(m.blocks?.filter((b) => b.t === "h").length > 2, id);
});

test("в английской версии нет русского текста", () => {
  const bad = all().filter(([p, s]) => /[А-Яа-яЁё]/.test(s) && !p.endsWith(".key"));
  assert.equal(bad.length, 0, bad.slice(0, 5).map((x) => x.join(": ")).join("\n"));
});

test("место урока по-английски: номер держится за слово", () => {
  assert.equal(C.placeOf("QM3"), "Quantitative Methods, module\u00a03");
  assert.equal(C.placeOf("ST3"), "Basics from scratch, lesson\u00a03");
});

test("в файлах с текстами нет битых символов", () => {
  const files = ["src/i18n/en.txt", ...readdirSync("content", { recursive: true }).filter((f) => f.endsWith(".txt")).map((f) => `content/${f}`)];
  const bad = files.flatMap((f) => readFileSync(f, "utf8").split("\n").flatMap((s, i) => (s.includes("\ufffd") ? [`${f}:${i + 1}: ${s}`] : [])));
  assert.deepEqual(bad, []);
});

test("в английской версии задачи с новыми числами — на английском", () => {
  for (let i = 0; i < C.COUNTS.gens; i++)
    for (let s = 1; s <= 40; s++) {
      const q = C.getQ(C.genId(i, s)), text = [q.q, q.exp, ...q.opts].join("\n").replace(/\$[^$]*\$/g, "");
      assert.doesNotMatch(text, /[А-Яа-яЁё]/, `${C.genName(i)}: ${text}`);
      assert.doesNotMatch(text, /\d,\d{1,2}(?!\d)|\d\u00a0\d{3}/, `${C.genName(i)}: ${text}`);
    }
});

test("в английской версии верный ответ принимается в том виде, в каком показан", async () => {
  const { checkNum } = await app.lib("session");
  const bad = [];
  for (let i = 0; i < C.COUNTS.gens; i++)
    for (let s = 1; s <= 40; s++) {
      const q = C.getQ(C.genId(i, s));
      if (checkNum(q, q.opts[q.ok]) !== "ok") bad.push(`${C.genName(i)}: ${q.opts[q.ok]}`);
    }
  assert.equal(bad.length, 0, `${bad.length} случаев\n${bad.slice(0, 5).join("\n")}`);
});

test("в английской версии валюта стоит перед суммой: USD 1,000", () => {
  const cur = "(USD|EUR|GBP|JPY|CHF)";
  const after = new RegExp(`\\d ${cur}(?![A-Z/]| per )`), formula = new RegExp(`\\$[^$]*\\$ ${cur}(?![A-Z/]| per )`), minus = new RegExp(`${cur} [−-]\\d`);
  const bad = all().filter(([, s]) => after.test(s.replace(/\$[^$]*\$/g, "")) || formula.test(s) || minus.test(s));
  assert.equal(bad.length, 0, `${bad.length} строк\n${bad.slice(0, 8).map((x) => x.join(": ")).join("\n")}`);
});

test("в английской версии числа пишутся по-английски: 0.25 и 1,000", () => {
  const bad = all().filter(([p, s]) => {
    if (p.endsWith(".tex")) return false; // в формуле запятая разделяет индексы
    if (p.startsWith(".ST3.") && ["1 250,75", "0,5"].includes(s)) return false; // урок показывает, как пишут в других странах
    const t = s.replace(/\$[^$]*\$/g, "");
    return /\d,\d{1,2}(?!\d)|\d,\d{4}|(?<![\d,])0,\d|\d[ \u00a0]\d{3}(?!\d)/.test(t);
  });
  assert.equal(bad.length, 0, `${bad.length} строк\n${bad.slice(0, 8).map((x) => x.join(": ")).join("\n")}`);
});
