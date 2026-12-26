// Открывает страницы целиком, как в браузере, и проверяет, что они работают.
import { test } from "node:test";
import assert from "node:assert/strict";
import { openApp } from "./app.mjs";

const ROUTES = [
  "#/", "#/learn", "#/learn/QM", "#/m/QM1", "#/m/QM1/2", "#/m/FI6/all", "#/m/FS4/all", "#/videos", "#/videos/QM1", "#/practice", "#/bank", "#/bank/B1", "#/bank/B3/1",
  "#/run", "#/exam", "#/exam-new/1", "#/result/0", "#/review", "#/cards", "#/formulas", "#/figures", "#/calc", "#/plan", "#/courses", "#/settings", "#/more", "#/search/duration",
];

for (const lang of ["ru", "en"])
  test(`все страницы открываются без ошибок: ${lang}`, async () => {
    const app = await openApp({ lang });
    try {
      const Se = await app.lib("session");
      await app.act(() => Se.startExam(1));
      const bad = [];
      for (const r of ROUTES) {
        await app.go(r);
        if (app.errors.length) bad.push(`${r}: ${app.errors.splice(0)[0]}`);
        else if (app.$$("h1").length !== 1) bad.push(`${r}: заголовков h1 — ${app.$$("h1").length}`);
        else if (lang === "en") {
          // «Русский» остаётся только в выборе языка
          const ru = app.$("main").textContent.replace("Русский", "").match(/[А-Яа-яЁё][^.]{0,60}/);
          if (ru) bad.push(`${r}: русский текст «${ru[0]}»`);
        }
      }
      assert.deepEqual(bad, []);
    } finally {
      await app.close();
    }
  });
