import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./app.mjs";

let app, S, C, numOf;
const SEEDS = 150;
before(async () => {
  app = await loadApp();
  S = await app.lib("session");
  C = await app.lib("content");
  ({ numOf } = await app.lib("t"));
});
after(() => app.close());

// каждая расчётная задача с разными числами
const each = (f) => {
  for (let i = 0; i < C.COUNTS.gens; i++) for (let s = 1; s <= SEEDS; s++) f(C.getQ(C.genId(i, s * 2221)), C.genName(i));
};
// первые примеры того, что пошло не так
const sample = (list) => list.slice(0, 5).join("\n");

test("целый ответ с ошибкой на единицу не принимается", () => {
  const q = C.getQ("g:67:1"); // 8 + 6 + 1 = 15%
  assert.equal(q.opts[q.ok], "15%");
  assert.equal(S.checkNum(q, "15"), "ok");
  assert.equal(S.checkNum(q, "14"), "no");
  assert.equal(S.checkNum(q, "16"), "no");
});

test("в задачах основ число можно ввести по-русски и по-английски", () => {
  const q = { q: "", opts: ["1\u00a0100,00 USD", "1\u00a0299,86 USD", "3\u00a0077,25 USD"], ok: 1, val: 1299.8628 };
  for (const x of ["1299,86", "1 299,86", "1\u00a0299,86 USD", "1299.86", "1,299.86", "1.299,86", "USD 1,299.86", "$1,299.86"]) assert.equal(S.checkNum(q, x), "ok", x);
  assert.equal(S.numPlaces(q), 2);
  assert.equal(S.checkNum(q, "1100"), "no");
  for (const x of ["−1299,86", "−USD 1,299.86"]) assert.equal(S.checkNum(q, x), "sign", x);
});

test("ответ, совпавший с неправильным вариантом, не принимается", () => {
  const bad = [];
  each((q, name) => q.opts.forEach((o, k) => k !== q.ok && S.checkNum(q, o) === "ok" && bad.push(`${name}: ${q.id}, верно ${q.opts[q.ok]}, принято ${o}`)));
  assert.equal(bad.length, 0, `${bad.length} случаев\n${sample(bad)}`);
});

test("верный ответ принимается", () => {
  const bad = [];
  each((q, name) => S.checkNum(q, q.opts[q.ok]) !== "ok" && bad.push(`${name}: ${q.id}, ${q.opts[q.ok]}`));
  assert.equal(bad.length, 0, sample(bad));
});

test("погрешность от округления в промежуточных шагах прощается", () => {
  // калькулятор с округлёнными шагами даёт результат, который отличается от точного на 0,1%
  const bad = [];
  let n = 0;
  each((q, name) => {
    for (const k of [0.999, 1.001]) {
      const typed = (q.val * k).toFixed(S.numPlaces(q));
      const isWrongOption = q.opts.some((o, j) => j !== q.ok && numOf(o) === +typed);
      if (isWrongOption) continue;
      n++;
      if (S.checkNum(q, typed) !== "ok") bad.push(`${name}: ${q.id}, верно ${q.opts[q.ok]} (точно ${q.val}), введено ${typed}`);
    }
  });
  assert.ok(n > 20000, `проверено ${n}`);
  assert.equal(bad.length, 0, `${bad.length} случаев\n${sample(bad)}`);
});

test("ответ с лишними знаками после запятой принимается", () => {
  const bad = [];
  each((q, name) => {
    const typed = q.val.toFixed(S.numPlaces(q) + 2);
    if (S.checkNum(q, typed) !== "ok") bad.push(`${name}: ${q.id}, верно ${q.opts[q.ok]}, введено ${typed}`);
  });
  assert.equal(bad.length, 0, `${bad.length} случаев\n${sample(bad)}`);
});

test("недоокруглённый неверный ответ не принимается: 14,6 вместо ровно 15", () => {
  assert.equal(S.checkNum(C.getQ("g:67:1"), "14,6"), "no");
});

test("формы записи одного и того же числа принимаются", () => {
  const percent = C.getQ("g:67:1"); // 15%
  for (const t of ["15%", " 15 ", "15,0", "15.0", "0.15", "0,15"]) assert.equal(S.checkNum(percent, t), "ok", t);
  assert.equal(S.checkNum(percent, "−15"), "sign");
  assert.equal(S.checkNum(percent, "пятнадцать"), null);
  assert.equal(S.checkNum(percent, ""), null);
});

test("разделитель тысяч можно писать, а можно не писать", () => {
  let q;
  each((x) => { if (!q && x.val > 1000 && S.numPlaces(x) === 0) q = x; });
  const shown = q.opts[q.ok];
  for (const t of [shown, shown.replace(/,/g, ""), shown.replace(/,/g, " ")]) assert.equal(S.checkNum(q, t), "ok", t);
});
