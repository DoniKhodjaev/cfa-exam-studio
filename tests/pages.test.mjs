// Открывает страницы целиком, как в браузере, и проверяет, что они работают.
import { test } from "node:test";
import assert from "node:assert/strict";
import { openApp } from "./app.mjs";

const ROUTES = [
  "#/", "#/learn", "#/learn/QM", "#/learn/ST", "#/learn/EX", "#/m/QM1", "#/m/QM1/2", "#/m/FI6/all", "#/m/FS4/all", "#/m/ST1", "#/m/ST7/all", "#/m/EX1", "#/m/EX4/all",
  "#/videos", "#/videos/QM1", "#/videos/ST1", "#/practice", "#/bank", "#/bank/B1", "#/bank/B3/1",
  "#/run", "#/exam", "#/exam-new/1", "#/result/0", "#/review", "#/cards", "#/formulas", "#/figures", "#/calc", "#/plan", "#/courses", "#/settings", "#/more", "#/search/duration",
];

for (const lang of ["ru", "en"])
  test(`все страницы открываются без ошибок: ${lang}`, async () => {
    const app = await openApp({ lang });
    try {
      const Se = await app.lib("session"), C = await app.lib("content");
      await app.act(() => Promise.all(["QM1", "FI6", "FS4", "ST1", "ST7", "EX1", "EX4"].map(C.loadTheory)));
      await app.act(() => Se.startExam(1));
      const bad = [];
      for (const r of ROUTES) {
        await app.go(r);
        if (app.errors.length) bad.push(`${r}: ${app.errors.splice(0)[0]}`);
        else if (app.$$("h1").length !== 1) bad.push(`${r}: заголовков h1 — ${app.$$("h1").length}`);
        // программа чтения с экрана ходит по заголовкам: уровень не пропускаем
        const levels = app.$$("main h1, main h2, main h3, main h4").map((h) => +h.tagName[1]);
        if (levels.some((n, i) => i && n > levels[i - 1] + 1)) bad.push(`${r}: пропущен уровень заголовка: ${levels.join(" ")}`);
        if (lang === "en") {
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
