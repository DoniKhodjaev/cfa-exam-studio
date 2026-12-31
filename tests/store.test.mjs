// Прогресс: два окна сразу, испорченные данные, редкая запись на диск.
import { test, before, after, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./app.mjs";

const KEY = "cfa1:state";
let app, St, Se, C;
before(async () => {
  app = await loadApp();
  St = await app.lib("store");
  Se = await app.lib("session");
  C = await app.lib("content");
});
after(() => app.close());
beforeEach(() => St.resetAll());

const disk = () => JSON.parse(app.disk.get(KEY));
const save = () => window.dispatchEvent(new Event("pagehide"));
// другое окно: прочитало диск, изменило своё и записало целиком; событие до нас может ещё не дойти
const other = (f, { event = true } = {}) => {
  const s = disk();
  app.disk.set(KEY, JSON.stringify({ ...s, ...f(s) }));
  if (event) window.dispatchEvent(Object.assign(new Event("storage"), { key: KEY }));
};
const answer = (id, ok) => (s) => ({ hist: [...s.hist, [Date.now(), "QM1", ok ? 1 : 0]], seen: { ...s.seen, [id]: 1 } });

test("ответ из другого окна не теряется, если здесь в этот момент идёт сохранение", () => {
  St.saveVideo("ролик", "QM1", 90, 600); // ждёт записи
  other(answer("QM1.1", true));
  save();
  assert.equal(disk().hist.length, 1);
  assert.equal(disk().videos.ролик.t, 90);
  assert.equal(St.get().hist.length, 1);
});

test("ответ из другого окна не теряется, даже если известие о нём опоздало", () => {
  St.saveVideo("ролик", "QM1", 90, 600);
  other(answer("QM1.1", true), { event: false });
  save();
  assert.equal(disk().hist.length, 1);
  assert.equal(disk().videos.ролик.t, 90);
});

test("закрытие окна, где ничего не меняли, ничего не затирает", () => {
  save();
  other(answer("QM1.1", true), { event: false });
  save();
  assert.equal(disk().hist.length, 1);
});

test("часы теста идут, пока в другом окне играет видео", () => {
  Se.startTraining({ codes: ["QM"], n: 10, timed: true, filter: "all" });
  save();
  for (let i = 1; i <= 5; i++) {
    for (let k = 0; k < 4; k++) Se.tickRun(1);
    other((s) => ({ videos: { ...s.videos, ролик: { m: "QM1", t: i * 4, d: 600, ts: i } } }));
  }
  assert.equal(St.get().run.spent, 20);
  assert.equal(St.get().videos.ролик.t, 20);
});

test("один тест в двух окнах: часы здесь не затирают ответ, данный там", () => {
  Se.startTraining({ codes: ["QM"], n: 10, timed: true, filter: "all" });
  save();
  Se.tickRun(1);
  other((s) => ({ run: { ...s.run, picks: { 0: { p: 1, ok: false } } } }));
  Se.tickRun(1);
  save();
  assert.deepEqual(disk().run.picks, { 0: { p: 1, ok: false } });
});

test("ход часов не записывается на диск каждую секунду", () => {
  Se.startTraining({ codes: ["QM"], n: 10, timed: true, filter: "all" });
  save();
  let writes = 0;
  const real = localStorage.setItem;
  localStorage.setItem = (...a) => (writes++, real(...a));
  mock.timers.enable({ apis: ["setTimeout", "Date"], now: Date.now() });
  try {
    for (let i = 0; i < 30; i++) {
      Se.tickRun(1);
      mock.timers.tick(1000);
    }
    assert.ok(writes >= 1 && writes <= 4, `записей: ${writes}`);
    // ответ при этом сохраняется сразу
    writes = 0;
    Se.tickRun(1);
    Se.pick(0, 1);
    mock.timers.tick(300);
    assert.equal(writes, 1);
    assert.ok(disk().run.picks[0]);
  } finally {
    mock.timers.reset();
    localStorage.setItem = real;
  }
});

test("поля неожиданного типа в файле не роняют сайт", () => {
  St.importData(JSON.stringify({ app: "cfa-exam-studio", state: { v: 1, videos: null, hist: {}, marks: "x", run: {}, exam: 5, lessons: { QM1: { passed: 1 } } } }));
  const s = St.get();
  assert.deepEqual([s.videos, s.hist, s.marks, s.run, s.exam], [{}, [], [], null, null]);
  assert.equal(s.lessons.QM1.passed, 1);
});

test("термин переименовали: карточка сохраняет прогресс", async () => {
  const { card } = await app.lib("cards");
  const x = { b: 3, due: "2027-01-01" };
  St.importData(JSON.stringify({ app: "cfa-exam-studio", state: { v: 1, cards: { "t:ET6:Independent practice": x, "t:QM1:Nominal rate": x } } }));
  const ids = Object.keys(St.get().cards);
  assert.equal(ids.length, 2);
  assert.deepEqual(St.get().cards["t:ET6:Independent business"], x);
  assert.ok(card("t:ET6:Independent business"));
});

test("начать новый тест можно, даже если в старом остались вопросы, которых больше нет", () => {
  St.set({ run: { seed: 1, i: 0, picks: { 0: { p: 0, ok: true }, 1: { p: 0, ok: false } }, ids: ["QM1.1", "QM1.999"], fb: "end", done: false } });
  assert.ok(Se.startTraining({ codes: ["QM"], n: 10, timed: false, filter: "all" }));
  assert.equal(St.get().run.ids.length, 10);
  assert.equal(St.get().hist.length, 1);
});

test("ответы по дням считаются без ограничения, старый прогресс пересчитывается из истории", () => {
  const list = Array.from({ length: 4100 }, () => ({ id: "QM1.1", m: "QM1", ok: true }));
  St.record(list);
  St.record(list.slice(0, 5));
  assert.deepEqual(St.get().days, { [St.dayKey()]: 4105 });
  const at = (d) => new Date(2027, 0, d, 12).getTime();
  St.importData(JSON.stringify({ app: "cfa-exam-studio", state: { v: 1, hist: [[at(4), "QM1", 1], [at(4), "QM1", 0], [at(5), "QM2", 1]] } }));
  assert.deepEqual(St.get().days, { "2027-01-04": 2, "2027-01-05": 1 });
});

test("браузер просят не удалять прогресс, когда есть что терять", () => {
  let asked = 0;
  const had = Object.getOwnPropertyDescriptor(navigator, "storage");
  Object.defineProperty(navigator, "storage", { value: { persist: async () => (asked++, true) }, configurable: true });
  try {
    St.record([{ id: "QM1.1", m: "QM1", ok: true }]);
    save();
    assert.equal(asked, 0);
    St.record(Array.from({ length: 100 }, () => ({ id: "QM1.1", m: "QM1", ok: true })));
    save();
    St.record([{ id: "QM1.1", m: "QM1", ok: true }]);
    save();
    assert.equal(asked, 1);
  } finally {
    had ? Object.defineProperty(navigator, "storage", had) : delete navigator.storage;
  }
});

test("язык сменили в другом окне: переключатель здесь работает", () => {
  let reloads = 0;
  location.reload = () => reloads++;
  other((s) => ({ settings: { ...s.settings, lang: "en" } }));
  St.setLang("en"); // эта страница ещё русская
  assert.equal(reloads, 1);
  St.setLang("ru");
  assert.equal(reloads, 1);
  assert.equal(disk().settings.lang, "ru");
});

test("прогресс, который не прочитался, не затирается", async () => {
  for (const text of ['{"v":1,"hist":[[1,"QM', '{"v":2,"hist":[]}']) {
    const b = await loadApp({ text });
    try {
      const S2 = await b.lib("store");
      assert.deepEqual(S2.get().hist, []);
      S2.set({ active: "2027-01-05" });
      window.dispatchEvent(new Event("pagehide"));
      assert.equal(b.disk.get("cfa1:state:bad"), text);
    } finally {
      await b.close();
    }
  }
});
