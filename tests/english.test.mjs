import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./app.mjs";

let app, C;
before(async () => {
  app = await loadApp({ lang: "en" });
  C = await app.lib("content");
});
after(() => app.close());

// все тексты уроков и разборов вместе с местом, где они лежат
function* strings(x, path = "") {
  if (typeof x === "string") yield [path, x];
  else if (x && typeof x === "object") for (const k of Object.keys(x)) if (k !== "checks" && k !== "key") yield* strings(x[k], `${path}.${k}`);
}
const all = () => [...strings(C.MODULES), ...strings(C.BANK, "bank")];

test("в английской версии нет русского текста", () => {
  const bad = all().filter(([p, s]) => /[А-Яа-яЁё]/.test(s) && !p.endsWith(".key"));
  assert.equal(bad.length, 0, bad.slice(0, 5).map((x) => x.join(": ")).join("\n"));
});

test("в английской версии числа пишутся по-английски: 0.25 и 1,000", () => {
  const bad = all().filter(([p, s]) => {
    if (p.endsWith(".tex")) return false; // в формуле запятая разделяет индексы
    const t = s.replace(/\$[^$]*\$/g, "");
    return /\d,\d{1,2}(?!\d)|\d,\d{4}|(?<![\d,])0,\d|\d[ \u00a0]\d{3}(?!\d)/.test(t);
  });
  assert.equal(bad.length, 0, `${bad.length} строк\n${bad.slice(0, 8).map((x) => x.join(": ")).join("\n")}`);
});
