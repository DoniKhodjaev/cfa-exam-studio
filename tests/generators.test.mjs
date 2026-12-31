import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./app.mjs";

let app, C;
before(async () => {
  app = await loadApp();
  C = await app.lib("content");
});
after(() => app.close());

const many = (name, n = 600) => {
  const i = Array.from({ length: C.COUNTS.gens }, (_, k) => k).find((k) => C.genName(k) === name);
  assert.notEqual(i, undefined, name);
  return Array.from({ length: n }, (_, s) => C.getQ(C.genId(i, s + 1)));
};

test("ускоренная амортизация не опускает актив ниже остаточной стоимости", () => {
  const bad = many("ddb").filter((q) => {
    const [, cost, rest, life] = q.q.match(/costs ([\d,]+), has a residual value of (\d+) and a useful life of (\d+)/).map((s) => +s.replace(",", ""));
    return cost * (1 - 2 / life) - q.val < rest - 1e-9;
  });
  assert.equal(bad.length, 0, `${bad.length} из 600, например: ${bad[0]?.q}`);
});

test("в каждом уроке основ, где считают, есть задачи с новыми числами", () => {
  const need = C.BASICS.ids.filter((id) => C.MODULES[id].formulas.length || id === "ST6");
  assert.ok(need.length > 10, need.join());
  assert.deepEqual(need.filter((id) => !C.gensOf(id).length), []);
});

test("задачи основ написаны по-русски, и числа в них тоже", async () => {
  const { numOf } = await app.lib("t");
  for (const i of C.BASICS.ids.flatMap(C.gensOf))
    for (let s = 1; s <= 80; s++) {
      const q = C.getQ(C.genId(i, s)), at = `${C.genName(i)}, ${q.id}`;
      // в формулах и на клавишах калькулятора точка
      const text = [q.q, q.exp, ...q.opts].join("\n").replace(/\$[^$]*\$|`[^`]*`/g, "");
      assert.match(q.q, /[а-я]/, at);
      assert.doesNotMatch(text, /\d\.\d|\d,\d{3},/, `${at}: ${text}`);
      const v = q.opts.map(numOf);
      assert.deepEqual(v, [...v].sort((a, b) => a - b), at);
      assert.ok(Math.abs(v[q.ok] - q.val) < 0.51, `${at}: ${q.opts[q.ok]}, точно ${q.val}`);
    }
});

test("в условиях и объяснениях задач нет сломанных чисел", () => {
  for (let i = 0; i < C.COUNTS.gens; i++)
    for (let s = 1; s <= 80; s++) {
      const q = C.getQ(C.genId(i, s * 37));
      assert.doesNotMatch([q.q, q.exp, ...q.opts].join("\n"), /NaN|undefined|null|Infinity|‹|\d{13}/, `${C.genName(i)}, ${q.id}`);
    }
});

test("верный ответ не выдаёт себя тем, что он один круглый", async () => {
  const { numOf } = await app.lib("t");
  // сколько нулей на конце целого числа: 240 000 → 4
  const zeros = (s) => (Number.isInteger(numOf(s)) ? /0*$/.exec(String(Math.abs(numOf(s))))[0].length : 0);
  const bad = [];
  for (let i = 0; i < C.COUNTS.gens; i++) {
    let n = 0;
    for (let s = 1; s <= 200; s++) {
      const q = C.getQ(C.genId(i, s * 13)), z = q.opts.map(zeros);
      assert.ok(!(q.val > 0 && q.opts.some((o, k) => k !== q.ok && numOf(o) === 0)), `${C.genName(i)}: ${q.opts.join(" | ")}`);
      if (z[q.ok] >= 3 && z.every((x, k) => k === q.ok || x < z[q.ok] - 1)) n++;
    }
    if (n > 20) bad.push(`${C.genName(i)}: ${n} из 200`);
  }
  assert.deepEqual(bad, []);
});

test("в косвенном методе CFO нет статей, которые «выросли на 0»", () => {
  const bad = many("cfo-indirect").filter((q) => /by 0\b/.test(q.q));
  assert.equal(bad.length, 0, `${bad.length} из 600, например: ${bad[0]?.q}`);
});
