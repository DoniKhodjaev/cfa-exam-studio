// Поиск, калькулятор, план: чистые функции без страниц.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./app.mjs";

let app;
before(async () => (app = await loadApp()));
after(() => app.close());

test("поиск не различает е и ё", async () => {
  const { find } = await app.lib("search");
  const names = (q) => find(q).map((x) => x.t);
  assert.ok(names("учёт").length > 0);
  assert.deepEqual(names("учет"), names("учёт"));
  assert.deepEqual(names("ОТЧЕТНОСТЬ"), names("отчётность"));
});

test("термин и формула из поиска открывают шаг «Формулы и термины»", async () => {
  const { find } = await app.lib("search");
  const { stepsOf } = await app.lib("steps");
  for (const kind of ["t", "f"]) {
    const hit = find("duration").find((x) => x.k === kind);
    const [, , id, step] = hit.href.split("/");
    assert.equal(stepsOf(id)[step].kind, "sum", hit.href);
  }
});

test("калькулятор понимает русскую и английскую запись чисел", async () => {
  const { readNum } = await app.lib("finance");
  // [ввод, по-русски, по-английски]. Вопросы написаны по-английски, поэтому 100,000 — всегда сто тысяч
  for (const [s, ru, en] of [
    ["1000", 1000, 1000],
    ["-1 000", -1000, -1000],
    ["−1000", -1000, -1000],
    ["0,5", 0.5, 0.5],
    ["5.25", 5.25, 5.25],
    ["5,125", 5.125, 5125],
    ["1,000", 1000, 1000],
    ["-100,000", -100000, -100000],
    ["0,500", 0.5, 0.5],
    ["1 234,500", 1234.5, 1234.5],
    ["100,000.50", 100000.5, 100000.5],
    ["1,000,000", 1e6, 1e6],
    ["12,5", 12.5, 12.5],
    ["8%", 8, 8],
    ["", null, null],
    ["abc", null, null],
    ["-", null, null],
  ]) {
    assert.equal(readNum(s, false), ru, `ru: «${s}»`);
    assert.equal(readNum(s, true), en, `en: «${s}»`);
  }
});

test("потоки для NPV и IRR разделяются правильно", async () => {
  const { readFlows } = await app.lib("finance");
  for (const [s, ru, en] of [
    ["-1000, 400, 500, 400", [-1000, 400, 500, 400], [-1000, 400, 500, 400]],
    ["-1000,400,500,400", [-1000, 400, 500, 400], [-1000, 400, 500, 400]],
    ["-1000 400 500", [-1000, 400, 500], [-1000, 400, 500]],
    ["-1000; 400,5; 500", [-1000, 400.5, 500], [-1000, 400.5, 500]],
    ["-1 000, 400,5, 500", [-1000, 400.5, 500], [-1000, 400.5, 500]],
    ["-1,000, 2,500, 300", [-1000, 2500, 300], [-1000, 2500, 300]],
    ["-1000,400,500, 400", [-1000, 400, 500, 400], [-1000, 400, 500, 400]],
    ["−1000, 400,", [-1000, 400], [-1000, 400]],
    ["", [], []],
  ]) {
    assert.deepEqual(readFlows(s, false), ru, `ru: «${s}»`);
    assert.deepEqual(readFlows(s, true), en, `en: «${s}»`);
  }
});

test("посчитанное число читается обратно без потерь", async () => {
  const { readNum, writeNum } = await app.lib("finance");
  for (const x of [1234.567, -100000, 0.05, 5.125, 1e6, -7, 0, 98771.994321]) for (const en of [false, true]) assert.equal(readNum(writeNum(x, en), en), x, `${x} → «${writeNum(x, en)}»`);
  assert.equal(writeNum(-100000.5, true), "-100,000.5");
  assert.equal(writeNum(-100000.5, false).replace(/\s/g, " "), "-100 000,5");
});

test("дела до экзамена: сроки своего окна и ничего прошедшего", async () => {
  const { todo } = await app.lib("plan");
  const raw = (exam, today) => todo(exam, today).map((x) => x.text).join("\n");
  const all = (exam, today) => raw(exam, today).replace(/\u00a0/g, " ");
  const aug = (today) => all("2027-08-15", today);
  for (const d of ["2026-12-26", "2027-01-20"]) assert.match(aug(d), /до 20 января: ранняя цена 1 140 USD вместо 1 490 USD/);
  assert.match(aug("2027-01-21"), /до 29 апреля. Цена 1 490 USD/);
  assert.doesNotMatch(aug("2027-01-21"), /до 20 января/);
  assert.match(aug("2027-04-30"), /Регистрация закончилась 29 апреля/);
  assert.match(aug("2027-05-06"), /крайний срок — 6 мая/);
  assert.doesNotMatch(aug("2027-05-07"), /6 мая/);
  assert.match(all("2027-11-15", "2026-12-31"), /откроется 9 февраля. До 13 апреля она стоит 1 140 USD/);
  // сумма и дата не рвутся между строками
  assert.doesNotMatch(raw("2027-08-15", "2026-12-26"), /\d (USD|января|мая|\d{3})/);
  // окно, сроков которого ещё нет
  assert.doesNotMatch(all("2028-02-20", "2026-12-26"), /января|USD/);
  assert.equal(new Set(["2027-05-12", "2027-08-15", "2028-02-20"].map((x) => todo(x, "2026-12-26").map((y) => y.id).join())).size, 1);
});

test("о сроке напоминаем за месяц и пока дело не отмечено", async () => {
  const { nextDue, todoKey } = await app.lib("plan");
  const due = (today, ids = [], exam = "2027-08-15") => nextDue({ settings: { exam }, todo: Object.fromEntries(ids.map((id) => [todoKey(exam, id), 1])) }, today);
  assert.equal(due("2026-12-20"), null);
  assert.match(due("2026-12-31").text, /20\u00a0января.* 1\u00a0140\u00a0USD/);
  assert.equal(due("2026-12-31").id, "register");
  assert.equal(due("2026-12-31", ["register"]), null);
  assert.equal(due("2027-02-10"), null);
  assert.match(due("2027-04-10").text, /29\u00a0апреля/);
  assert.equal(due("2027-04-10", ["register"]).id, "place");
  assert.equal(due("2027-04-10", ["register", "place"]), null);
  // практический модуль нужен до объявления результатов
  assert.equal(due("2027-06-20", ["register", "place"]).id, "module");
  assert.equal(due("2027-09-10", ["register", "place"]).id, "module");
  assert.equal(due("2027-06-20", ["register", "place", "module"]), null);
  // у другого окна свои дела
  assert.equal(due("2027-04-01", [], "2027-11-15").id, "register");
  assert.equal(due("2026-12-31", [], "2028-02-20"), null);
});
