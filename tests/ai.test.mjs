// Объяснения от Claude. Вместо api.anthropic.com — заглушка с описанным в документации поведением.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./app.mjs";

let app, A, C, sent;
const realFetch = globalThis.fetch;
before(async () => {
  app = await loadApp();
  A = await app.lib("ai");
  C = await app.lib("content");
});
after(() => {
  globalThis.fetch = realFetch;
  return app.close();
});

// размышление включено по умолчанию и расходует тот же max_tokens, что и ответ
const THINKING = { type: "thinking", thinking: "", signature: "x" };
const reply = (f) => (globalThis.fetch = async (url, o) => ((sent = JSON.parse(o.body)), f(sent)));
const json = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: { "content-type": "application/json" } });
const says = (text, stop_reason = "end_turn") => json({ content: [THINKING, { type: "text", text }], stop_reason });
beforeEach(() => reply(() => says("Ответ")));

const asked = () => sent.messages.map((m) => m.content).join("\n");
const MODEL = "claude-sonnet-5-6";

test("долгое размышление не съедает ответ", async () => {
  const think = 5000, answer = 800;
  reply((b) => (b.max_tokens >= think + answer ? says("Готовое объяснение") : json({ content: [THINKING], stop_reason: "max_tokens" })));
  assert.equal(await A.explain(C.getQ("QM1.1"), { picked: 0 }, MODEL), "Готовое объяснение");
});

test("пустой ответ — это ошибка с текстом, а не пустое место", async () => {
  reply(() => json({ content: [THINKING], stop_reason: "max_tokens" }));
  await assert.rejects(A.explain(C.getQ("QM1.1"), { picked: 0 }, MODEL), /пустой ответ/);
});

test("при отказе обрывок ответа не показывается", async () => {
  reply(() => says("Начало отв", "refusal"));
  await assert.rejects(A.explain(C.getQ("QM1.1"), { picked: 0 }, MODEL), /отказался/);
});

test("ошибка сервера показана словами, а не разметкой", async () => {
  reply(() => json({ type: "error", error: { type: "billing_error", message: "Your credit balance is too low" } }, 402));
  await assert.rejects(A.explain(C.getQ("QM1.1"), { picked: 0 }, MODEL), (e) => /Your credit balance is too low/.test(e.message) && !/[{}"]/.test(e.message));
  reply(() => json({ type: "error", error: { type: "overloaded_error", message: "Overloaded" } }, 529));
  await assert.rejects(A.explain(C.getQ("QM1.1"), { picked: 0 }, MODEL), /перегружен/);
  reply(() => new Response("<html>Bad gateway</html>", { status: 502 }));
  await assert.rejects(A.explain(C.getQ("QM1.1"), { picked: 0 }, MODEL), (e) => !/</.test(e.message));
});

test("Claude видит, что ответил ученик: вариант, число или ничего", async () => {
  const q = C.getQ("g:0:11");
  const bad = (q.ok + 1) % 3;
  await A.explain(q, { picked: bad }, MODEL);
  assert.ok(asked().includes(`[ответ ученика] ${q.opts[bad]}`));
  assert.match(asked(), /в чём ошибка выбранного варианта/);

  await A.explain(q, { typed: "123.456" }, MODEL);
  assert.match(asked(), /Ответ ученика: 123\.456/);
  assert.ok(asked().includes(q.opts[q.ok]));
  assert.doesNotMatch(asked(), /выбранного варианта/);

  for (const a of [{}, { picked: q.ok }]) {
    await A.explain(q, a, MODEL);
    assert.doesNotMatch(asked(), /выбранного варианта/);
  }
});

test("к вопросу из разбора сделки приложено условие с цифрами", async () => {
  const q = C.BANK[0].qs[0]; // DSCR молочного завода
  await A.explain(q, { picked: 0 }, MODEL);
  assert.match(asked(), /EBITDA \| 48,0/);
  assert.match(asked(), /Погашение тела, 100 ÷ 5 лет \| 20,0/);
});
