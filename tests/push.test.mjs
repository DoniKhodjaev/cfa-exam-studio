// Напоминание: текст на языке ученика и понятные ошибки. Язык сервер узнаёт по названию следующего урока.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./app.mjs";
import { message } from "../supabase/functions/cfa-push/message.js";

const CY = /[а-яё]/i;
const row = (x) => ({ hour: 20, last_active: "2027-03-01", exam: "2027-08-15", next: "Виды доходности", ...x });

test("русское напоминание", () => {
  assert.deepEqual(message(row(), "2027-03-02"), { title: "Сегодня ещё не занимался", body: "Дальше: «Виды доходности». Хватит и 15 минут. До экзамена 166 дней." });
  assert.equal(message(row(), "2027-03-04").title, "Перерыв уже 3 дня");
  assert.equal(message(row({ next: null }), "2027-08-14").body, "Реши десять вопросов. Хватит и 15 минут. До экзамена 1 день.");
  assert.equal(message(row(), "2027-08-15").body, "Дальше: «Виды доходности». Хватит и 15 минут.");
  assert.deepEqual(message(row(), "2027-03-02", true), { title: "Напоминания включены", body: "Придёт в 20:00, если за день не было ни одного занятия." });
});

test("английское напоминание", () => {
  const en = row({ next: "Types of Financial Returns" });
  assert.deepEqual(message(en, "2027-03-02"), { title: "You have not studied today", body: "Next: “Types of Financial Returns”. 15 minutes is enough. 166 days until the exam." });
  assert.equal(message(en, "2027-03-04").title, "3 days without studying");
  assert.equal(message(en, "2027-08-14").body, "Next: “Types of Financial Returns”. 15 minutes is enough. 1 day until the exam.");
  assert.equal(message(en, "2027-08-15").body, "Next: “Types of Financial Returns”. 15 minutes is enough.");
  assert.deepEqual(message(en, "2027-03-02", true), { title: "The reminder is on", body: "It will come at 20:00 on days when you have not studied." });
});

for (const lang of ["ru", "en"])
  test(`по названию любого урока виден язык сайта: ${lang}`, async () => {
    const app = await loadApp({ lang });
    try {
      const { MODULES, ORDER } = await app.lib("content");
      assert.deepEqual(ORDER.map((id) => MODULES[id].ru).filter((t) => CY.test(t) !== (lang === "ru")), []);
    } finally {
      await app.close();
    }
  });

// Устройство с включённым напоминанием: отвечает server, sent — что ему ушло
const PID = "11111111-1111-4111-8111-111111111111";
async function device(opt, server) {
  const app = await loadApp(opt);
  app.disk.set("cfa1:push", JSON.stringify({ endpoint: "https://fcm.googleapis.com/x", hour: 20, pid: PID }));
  const sent = [];
  const old = { fetch: globalThis.fetch, sw: Object.getOwnPropertyDescriptor(navigator, "serviceWorker"), on: Object.getOwnPropertyDescriptor(navigator, "onLine") };
  globalThis.fetch = async (url, { body }) => (sent.push(JSON.parse(body)), server());
  const sub = { endpoint: "https://fcm.googleapis.com/x", toJSON: () => ({ endpoint: "https://fcm.googleapis.com/x" }) };
  Object.defineProperty(navigator, "serviceWorker", { value: { getRegistration: async () => ({ pushManager: { getSubscription: async () => sub } }) }, configurable: true });
  Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
  return {
    app,
    sent,
    push: await app.lib("push"),
    async close() {
      globalThis.fetch = old.fetch;
      for (const [k, d] of [["serviceWorker", old.sw], ["onLine", old.on]]) d ? Object.defineProperty(navigator, k, d) : delete navigator[k];
      await app.close();
    },
  };
}

for (const [lang, own] of [["ru", (s) => CY.test(s)], ["en", (s) => !CY.test(s)]])
  test(`ошибки сервера приходят на языке сайта: ${lang}`, async () => {
    let status;
    const d = await device({ lang }, () => new Response(JSON.stringify({ error: "Подписка не найдена" }), { status }));
    try {
      for (status of [400, 404, 429, 500, 502]) {
        const err = await d.push.test().then(() => assert.fail("ошибки не было"), (e) => e.message);
        assert.ok(own(err), `${status}: ${err}`);
        assert.doesNotMatch(err, /Подписка не найдена/);
      }
    } finally {
      await d.close();
    }
  });

test("сменил язык, ещё ни разу не занимаясь: сервер узнаёт новое название урока", async () => {
  const d = await device({ lang: "en", saved: { pid: PID } }, () => new Response("{}"));
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    d.app.disk.set("cfa1:ping", JSON.stringify([PID, undefined, "Доходность финансовых активов", "2027-08-15"].join("|")));
    await d.push.startPush();
    mock.timers.tick(2000);
    for (let i = 0; i < 20; i++) await Promise.resolve();
    assert.equal(d.sent.length, 1);
    assert.equal(d.sent[0].action, "subscribe");
    assert.ok(d.sent[0].next && !CY.test(d.sent[0].next));
  } finally {
    mock.timers.reset();
    await d.close();
  }
});
