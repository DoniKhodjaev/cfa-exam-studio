import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./app.mjs";

let app, S, store, C;
before(async () => {
  app = await loadApp();
  S = await app.lib("session");
  store = await app.lib("store");
  C = await app.lib("content");
});
after(() => app.close());
beforeEach(() => store.resetAll());

const { get } = { get: () => store.get() };
// отвечает на вопрос i верно или неверно
const reply = (i, right) => {
  const q = C.getQ(get().run.ids[i]);
  S.pick(i, right ? q.ok : (q.ok + 1) % 3);
};
const errors = () => Object.keys(get().err);

test("тест на время: в журнал ошибок попадают только ответы, а не пропуски", () => {
  S.startTraining({ codes: ["QM", "FI"], n: 20, timed: true, filter: "all" });
  reply(0, true);
  reply(1, false);
  S.finishRun();
  assert.deepEqual(errors(), [store.errKey(get().run.ids[1])]);
});

test("тест на время: пропущенные вопросы не считаются решёнными", () => {
  S.startTraining({ codes: ["QM", "FI"], n: 20, timed: true, filter: "all" });
  reply(0, true);
  S.finishRun();
  assert.equal(get().hist.length, 1);
  assert.equal(Object.keys(get().seen).length, 1);
});

test("тест на время: пропуск снижает результат, как на экзамене", () => {
  S.startTraining({ codes: ["QM", "FI"], n: 20, timed: true, filter: "all" });
  reply(0, true);
  reply(1, true);
  S.finishRun();
  assert.equal(get().run.score, 2 / 20);
});

test("пробный экзамен: пропуски не попадают в журнал ошибок, но снижают результат", () => {
  S.startExam(1);
  const { exam } = get();
  const q = (i) => C.getQ(exam.ids[i]);
  store.set({ exam: { ...exam, ans: { 0: q(0).ok, 1: (q(1).ok + 1) % 3 } } });
  S.finishExam();
  assert.deepEqual(errors(), [store.errKey(exam.ids[1])]);
  assert.equal(get().hist.length, 2);
  assert.equal(get().exams[0].ok, 1);
  assert.equal(get().exams[0].ids.length, 180);
});

test("часы теста: время идёт, пока страница открыта", () => {
  S.startTraining({ codes: ["QM"], n: 10, timed: true, filter: "all" });
  assert.equal(S.leftOf(get().run), 900);
  S.tickRun(1);
  S.tickRun(1);
  assert.equal(S.leftOf(get().run), 898);
});

test("часы теста: вернулся на следующий день, тест не закончился", () => {
  S.startTraining({ codes: ["QM"], n: 10, timed: true, filter: "all" });
  reply(0, true);
  S.tickRun(24 * 3600); // телефон был заблокирован с открытой страницей
  assert.equal(get().run.done, false);
  assert.equal(S.leftOf(get().run), 900 - S.MAX_GAP);
});

test("часы теста: когда время вышло, тест завершается сам", () => {
  S.startTraining({ codes: ["QM"], n: 10, timed: true, filter: "all" });
  reply(0, true);
  for (let i = 0; i < 900; i++) S.tickRun(1);
  assert.equal(get().run.done, true);
  assert.equal(get().run.spent, 900);
  assert.equal(get().run.score, 0.1);
});

test("в итоге показано время занятий, а не время от начала до конца", () => {
  S.startTraining({ codes: ["QM"], n: 10, timed: false, filter: "all" });
  for (let i = 0; i < 65; i++) S.tickRun(1);
  reply(0, true);
  S.finishRun();
  assert.equal(get().run.spent, 65);
});

test("часы пробного: сессия не заканчивается из-за закрытого ноутбука", () => {
  S.startExam(1);
  S.tickExam(1);
  S.tickExam(9 * 3600);
  assert.equal(get().exam.phase, "run");
  assert.equal(get().exam.left, S.SECTION_TIME - 1 - S.MAX_GAP);
});

test("часы пробного: по времени первая сессия уходит на перерыв, вторая завершает экзамен", () => {
  S.startExam(1);
  store.set((s) => ({ exam: { ...s.exam, left: 0.5 } }));
  S.tickExam(1);
  assert.equal(get().exam.phase, "break");
  store.set((s) => ({ exam: { ...s.exam, phase: "run", sec: 2, i: 90, left: 0.5 } }));
  S.tickExam(1);
  assert.equal(get().exam, null);
  assert.equal(get().exams.length, 1);
});

test("начал новый тест, не закончив старый: ответы старого сохраняются", () => {
  S.startTraining({ codes: ["QM"], n: 10, timed: true, filter: "all" });
  reply(0, true);
  reply(1, false);
  const wrong = store.errKey(get().run.ids[1]);
  S.startTraining({ codes: ["FI"], n: 10, timed: false, filter: "all" });
  assert.equal(get().hist.length, 2);
  assert.deepEqual(errors(), [wrong]);
});

test("тренировку с разбором сразу можно закончить раньше: итог только по решённым", () => {
  S.startTraining({ codes: ["QM", "FI"], n: 20, timed: false, filter: "all" });
  const first = get().run.ids.slice(0, 3);
  reply(0, true);
  reply(1, false);
  reply(2, true);
  S.goTo(2);
  S.finishRun();
  const { run } = get();
  assert.deepEqual(run.ids, first);
  assert.equal(run.score, 2 / 3);
  assert.deepEqual(Object.values(run.picks).map((p) => p.ok), [true, false, true]);
});

test("тест урока, законченный раньше, засчитывает пропуски как ошибки в результате", () => {
  S.startModuleTest("QM1");
  const n = get().run.ids.length;
  reply(0, true);
  S.finishRun();
  assert.equal(get().run.ids.length, n);
  assert.equal(get().run.score, 1 / n);
  assert.equal(get().lessons.QM1.passed, 0);
});
