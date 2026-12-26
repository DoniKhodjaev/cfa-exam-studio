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

test("в косвенном методе CFO нет статей, которые «выросли на 0»", () => {
  const bad = many("cfo-indirect").filter((q) => /by 0\b/.test(q.q));
  assert.equal(bad.length, 0, `${bad.length} из 600, например: ${bad[0]?.q}`);
});
