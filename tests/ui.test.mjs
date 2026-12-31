// Поведение страниц: то, что видит и нажимает ученик.
import { test } from "node:test";
import assert from "node:assert/strict";
import { openApp } from "./app.mjs";

const withApp = (opt, f) => async () => {
  const app = await openApp(opt);
  try {
    await f(app);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
};
const run = (x) => ({ seed: 1, i: 0, picks: {}, spent: 0, done: false, fb: "now", back: "#/practice", ...x });
const main = (app) => app.$("main").textContent;

test("у теста и пробного экзамена есть заголовок страницы", withApp({}, async (app) => {
  const Se = await app.lib("session");
  await app.act(() => Se.startTraining({ codes: ["QM"], n: 5, timed: false, filter: "all" }));
  await app.go("#/run");
  assert.equal(app.$("h1")?.textContent, "Тренировка");
  await app.act(() => Se.startExam(1));
  await app.go("#/exam");
  assert.equal(app.$("h1")?.textContent, "Сессия 1, вопрос 1 из 90");
}));

test("название начатого теста переводится вместе с языком", withApp({ lang: "en", hash: "#/run", saved: { run: run({ kind: "module", m: "QM1", title: "Тест: Доходность финансовых активов", ids: ["QM1.1", "QM1.2"] }) } }, async (app) => {
  assert.doesNotMatch(main(app), /[А-Яа-яЁё]/);
  await app.go("#/practice");
  assert.doesNotMatch(main(app), /[А-Яа-яЁё]/);
}));

test("верный ответ числом не просит назвать причину ошибки", withApp({}, async (app) => {
  const [Se, Co, St] = [await app.lib("session"), await app.lib("content"), await app.lib("store")];
  const id = "g:0:11";
  const q = Co.getQ(id);
  await app.act(() => {
    St.record([{ id, m: q.m, ok: false }]); // раньше в этой задаче была ошибка
    St.set({ run: run({ kind: "num", input: true, ids: [id] }) });
    Se.answerNum(0, q.opts[q.ok]);
    Se.finishRun();
  });
  await app.go("#/run");
  assert.match(main(app), /100%: 1 из 1/);
  assert.equal(app.$$(".tags").length, 0);
}));

test("текст урока загружается отдельно: шаги видны сразу, теория следом", withApp({ hash: "#/m/FI6/1" }, async (app) => {
  const { loadTheory, MODULES } = await app.lib("content");
  assert.ok(app.$$(".step-bar a").length > 4);
  await app.act(() => loadTheory("FI6"));
  const p = MODULES.FI6.blocks.find((b) => b.t === "p").s.replace(/[*$`].*/, "");
  assert.ok(main(app).replace(/\u00a0/g, " ").includes(p), p);
}));

test("текст урока не загрузился: сообщение, а тест урока работает", withApp({ hash: "#/m/FI6/1", broken: "05-fixed.txt?theory" }, async (app) => {
  await app.act(() => new Promise((r) => setTimeout(r, 300)));
  assert.match(main(app), /Текст урока не загрузился/);
  const { stepsOf } = await app.lib("steps");
  await app.go(`#/m/FI6/${stepsOf("FI6").length - 1}`);
  assert.ok(app.button("Пройти тест"));
  await app.go("#/m/FI6/all");
  assert.match(main(app), /Текст урока не загрузился/);
}));

test("просьба объяснить иначе отправляет введённое число", withApp({ hash: "#/run", saved: { run: run({ kind: "num", input: true, ids: ["g:0:11"], picks: { 0: { x: "987.65", ok: false } } }) } }, async (app) => {
  const real = globalThis.fetch;
  let sent;
  globalThis.fetch = async (url, o) => ((sent = o.body), Response.json({ content: [{ type: "text", text: "Другое объяснение" }], stop_reason: "end_turn" }));
  try {
    app.window.localStorage.setItem("cfa1:aikey", "ключ для теста");
    await app.go("#/practice");
    await app.go("#/run");
    await app.click("Объяснить иначе");
    assert.match(sent, /987\.65/);
    assert.match(main(app), /Другое объяснение/);
  } finally {
    globalThis.fetch = real;
  }
}));

test("сломанная страница показывает сообщение, остальные работают", async () => {
  const app = await openApp({ saved: { run: run({ kind: "train", title: "Тренировка", ids: ["QM1.999"] }) } });
  try {
    await app.go("#/run");
    assert.match(main(app), /Страница не открылась/);
    assert.ok(app.$(".tabs"), "меню осталось");
    await app.go("#/plan");
    assert.equal(app.$("h1").textContent, "План до экзамена");
  } finally {
    await app.close();
  }
});

test("сломалось меню: сообщение вместо пустого экрана", async () => {
  // в старых браузерах у matchMedia нет addEventListener, и меню падает ещё до страницы
  const app = await openApp({ hash: "#/plan", prepare: (w) => (w.matchMedia = () => ({ matches: false })) });
  try {
    assert.match(app.text(), /Страница не открылась/);
    assert.ok(app.button("Обновить страницу"));
  } finally {
    await app.close();
  }
});

test("график не загрузился: урок остаётся на месте", withApp({ hash: "#/m/QM2", broken: "/figs/index.jsx", saved: { settings: { lang: "ru", view: "all" } } }, async (app) => {
  await app.act(() => new Promise((r) => setTimeout(r, 300)));
  assert.match(main(app), /График не загрузился/);
  assert.doesNotMatch(main(app), /Страница не открылась/);
}));

test("цвет строки браузера меняется вместе с темой", withApp({}, async (app) => {
  const St = await app.lib("store");
  const color = () => app.$('meta[name="theme-color"]').content.toLowerCase();
  assert.equal(color(), "#fbf9f7");
  await app.act(() => St.setSettings({ theme: "dark" }));
  assert.equal(color(), "#171513");
  await app.act(() => St.setSettings({ theme: "light" }));
  assert.equal(color(), "#fbf9f7");
}));

test("в перерыве пробного страница «Практика» не пишет про первую сессию", withApp({}, async (app) => {
  const Se = await app.lib("session");
  await app.act(() => {
    Se.startExam(2);
    Se.endSection();
  });
  await app.go("#/practice");
  const note = app.$$(".note").at(-1).textContent;
  assert.match(note, /пробный 2/);
  assert.match(note, /первая сессия сдана/);
  assert.doesNotMatch(note, /осталось/);
}));

test("вторая сессия пробного открывается на вопросе, без списка всех вопросов", withApp({}, async (app) => {
  const Se = await app.lib("session");
  await app.act(() => Se.startExam(1));
  await app.go("#/exam");
  await app.click("Все вопросы");
  assert.equal(app.$$(".navgrid").length, 1);
  await app.click("Сдать сессию"); // спрашивает подтверждение
  await app.click("Сдать сессию");
  await app.click("Начать вторую сессию");
  assert.equal(app.$("h1").textContent, "Сессия 2, вопрос 1 из 90");
  assert.equal(app.$$(".navgrid").length, 0);
}));

test("после возврата из результата поиск помнит запрос", withApp({ hash: "#/search" }, async (app) => {
  const box = app.$("main input");
  await app.act(() => {
    Object.getOwnPropertyDescriptor(app.window.HTMLInputElement.prototype, "value").set.call(box, "duration");
    box.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  });
  assert.ok(app.$$("main .hits a").length > 3);
  assert.equal(app.window.location.hash, "#/search/duration");
}));

test("после дня экзамена главная не пишет «День экзамена»", withApp({ saved: { settings: { lang: "ru", exam: "2020-02-01", start: "2019-10-01" } } }, async (app) => {
  assert.match(app.$(".head").textContent, /Экзамен прошёл/);
}));

test("браузер не смог сохранить прогресс: предупреждение видно сразу и исчезает, когда получилось", withApp({}, async (app) => {
  const St = await app.lib("store");
  const save = () => app.act(() => app.window.dispatchEvent(new app.window.Event("pagehide")));
  const proto = app.window.Storage.prototype;
  const real = proto.setItem;
  proto.setItem = () => {
    throw new Error("QuotaExceededError");
  };
  await app.act(() => St.set({ active: "2027-01-05" }));
  await save();
  assert.match(main(app), /Браузер не сохраняет прогресс/);
  proto.setItem = real;
  await app.act(() => St.set({ active: "2027-01-06" }));
  await save();
  assert.doesNotMatch(main(app), /Браузер не сохраняет прогресс/);
}));

test("загрузку файла с прогрессом можно отменить", withApp({ hash: "#/settings", saved: { lessons: { QM1: { read: 1, passed: 1 } } } }, async (app) => {
  const St = await app.lib("store");
  const file = { text: async () => JSON.stringify({ app: "cfa-exam-studio", state: { v: 1, lessons: {} } }) };
  const box = app.$('input[type="file"]');
  Object.defineProperty(box, "files", { value: [file] });
  await app.act(() => box.dispatchEvent(new app.window.Event("change", { bubbles: true })));
  assert.match(main(app), /Прогресс загружен/);
  assert.deepEqual(St.get().lessons, {});
  await app.click("Вернуть прежний");
  assert.equal(St.get().lessons.QM1.passed, 1);
}));

test("статистика считает все ответы, а не последние 4000", withApp({}, async (app) => {
  const St = await app.lib("store");
  await app.act(() => St.record(Array.from({ length: 4100 }, () => ({ id: "QM1.1", m: "QM1", ok: true }))));
  const n = app.$$(".stats div").find((x) => x.querySelector("dt").textContent === "Ответов");
  assert.equal(n.querySelector("dd").textContent, "4100");
}));

test("заголовок вкладки называет страницу", withApp({}, async (app) => {
  await app.go("#/plan");
  assert.equal(app.window.document.title, "План до экзамена | CFA Level I Studio");
  await app.go("#/");
  assert.equal(app.window.document.title, "CFA Level I Studio");
}));
