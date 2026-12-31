// Курс целиком: загрузка теории, порядок уроков, вводная часть и уроки об экзамене.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { loadApp } from "./app.mjs";

let app, C;
before(async () => {
  app = await loadApp();
  C = await app.lib("content");
});
after(() => app.close());
beforeEach(async () => (await app.lib("store")).resetAll());

test("до загрузки теории урок знает свои шаги, после — весь текст", async () => {
  const { stepsOf } = await app.lib("steps");
  const m = C.MODULES.FI6;
  assert.deepEqual([...new Set(m.blocks.map((b) => b.t))].sort(), ["fig", "h"]);
  assert.ok(!m.ready);
  const before = stepsOf("FI6").map((s) => s.title);
  await C.loadTheory("FI6");
  assert.ok(m.ready);
  assert.ok(m.blocks.some((b) => b.t === "p"));
  const steps = stepsOf("FI6");
  assert.deepEqual(steps.map((s) => s.title), before);
  for (const s of steps.filter((x) => x.kind === "sec")) assert.ok(s.blocks.length, s.title);
  assert.ok(steps.some((s) => s.recall), "вопрос на память");
});

test("вопрос на память не спрашивает термин раньше, чем его объяснили", async () => {
  const { stepsOf } = await app.lib("steps");
  await Promise.all(Object.keys(C.MODULES).map(C.loadTheory));
  const start = (en) => en.toLowerCase().replace(/\s*\(.*\)/, "").replace(/s$/, "");
  const early = [];
  for (const id of Object.keys(C.MODULES)) {
    const secs = stepsOf(id).filter((s) => s.kind === "sec");
    // объяснение — там, где термин впервые выделен жирным
    const bold = secs.map((s) => (JSON.stringify(s.blocks).match(/\*\*[^*]+\*\*/g) || []).join(" ").toLowerCase());
    secs.forEach((s, i) => {
      const at = s.recall ? bold.findIndex((x) => x.includes(start(s.recall.en))) : -1;
      if (at > i) early.push(`${id}: «${s.recall.en}» после раздела ${i + 1}, а объяснён в разделе ${at + 1}`);
    });
  }
  assert.deepEqual(early, []);
});

test("после раздела спрашивают термин, который в нём объяснили, а не просто упомянули", async () => {
  const { stepsOf } = await app.lib("steps");
  const p = (...x) => ({ t: "p", s: x.join(" ") });
  const terms = ["Beta", "Alpha", "Gamma"].map((en) => ({ en, ru: en }));
  const blocks = [{ t: "h", s: "Первый" }, p("Из-за beta нужна **Alpha**."), { t: "h", s: "Второй" }, p("Теперь **Beta**, она больше gamma."), { t: "h", s: "Третий" }, p("Пример без новых слов."), { t: "h", s: "Четвёртый" }, p("Слово gamma без выделения.")];
  C.MODULES.ZZ1 = { id: "ZZ1", ready: true, terms, blocks, quiz: [] };
  assert.deepEqual(stepsOf("ZZ1").filter((s) => s.kind === "sec").map((s) => s.recall?.en), ["Alpha", "Beta", "Gamma", undefined]);
  delete C.MODULES.ZZ1;
});

const done = { open: 1, read: 1, passed: 1 };
const settings = (x) => ({ ...x, start: "2027-01-04", exam: "2027-08-15" });

test("курс идёт от основ через программу к экзамену", () => {
  assert.equal(C.COURSE[0], "ST1");
  assert.equal(C.COURSE.at(-1), "EX6");
  assert.deepEqual(C.COURSE.filter((id) => /^(ST|EX)/.test(id) === false), C.ORDER);
  assert.equal(new Set(C.COURSE).size, 15 + 102 + 6);
  for (const id of C.COURSE) assert.ok(C.MODULES[id].simple, `${id}: нет вступления`);
  // вводные уроки и уроки об экзамене не выдают за программу
  assert.equal(C.COUNTS.modules, 102);
  assert.equal(C.COUNTS.questions, C.ORDER.reduce((n, id) => n + C.MODULES[id].quiz.length, 0));
  assert.ok(C.TOPICS.every((t) => t.w));
});

test("новичок начинает с основ, а кто уже учит темы экзамена, продолжает с них", async () => {
  const { nextLesson } = await app.lib("plan");
  const next = (lessons, basics = null) => nextLesson({ lessons, settings: { basics } });
  assert.equal(next({}), "ST1");
  assert.equal(next({ ST1: done }), "ST2");
  // открыл и не читал — ещё не начал
  assert.equal(next({ QM1: { open: 5, step: 0 } }), "ST1");
  // занимался до появления основ
  assert.equal(next({ QM1: done }), "QM2");
  assert.equal(next({ QM1: done, ST3: { open: 9, step: 2, ts: 9 } }), "ST3", "сам открыл вводный урок");
  // начал с основ и заглянул вперёд
  assert.equal(next({ ST1: done, QM1: { ...done, open: 5, read: 5, passed: 5 } }), "ST2");
  // полистал сложный урок из любопытства: основы из плана не пропали
  const { skipBasics } = await app.lib("plan");
  const skip = (lessons) => skipBasics({ lessons, settings: { basics: null } });
  assert.equal(skip({ CF5: { open: 5, step: 3, ts: 5 } }), false);
  assert.equal(skip({ CF5: { open: 5, step: 12, ts: 5, read: 6 } }), true, "дочитал до конца");
  // важно, что дочитал раньше, а не что открыл
  assert.equal(skip({ QM1: { open: 1, step: 12, ts: 9, read: 9 }, ST1: { open: 2, read: 3, passed: 3 } }), false, "основы дочитал раньше");
  // выбрал сам
  assert.equal(next({}, false), "QM1");
  assert.equal(next({ ST1: { open: 1, step: 2, ts: 1 } }, false), "QM1", "пропустил уже начатые основы");
  assert.equal(next({ ST1: { open: 1, step: 2, ts: 1 }, ...Object.fromEntries([...C.ORDER, ...C.EXAM.ids].map((id) => [id, done])) }, false), undefined);
  assert.equal(next({ QM1: done }, true), "ST1");
  // в конце курса — уроки об экзамене
  assert.equal(next(Object.fromEntries(C.ORDER.map((id) => [id, done]))), "EX1");
  assert.equal(next(Object.fromEntries(C.COURSE.map((id) => [id, done]))), undefined);
});

test("следующий урок — тот, который открывал последним и не закончил", async () => {
  const { nextLesson } = await app.lib("plan");
  const lessons = { ST1: done, ST4: { open: 2, step: 3, ts: 200 }, EX1: { open: 3, step: 1, ts: 100 } };
  assert.equal(nextLesson({ lessons, settings: { basics: null } }), "ST4");
  // заглянул в далёкий урок, вернулся и сдал свой: дальше по порядку
  const back = { ST1: { open: 1, read: 5, passed: 5 }, CF5: { open: 2, step: 3, ts: 2 } };
  assert.equal(nextLesson({ lessons: back, settings: { basics: null } }), "ST2");
  assert.equal(nextLesson({ lessons: { ...back, CF5: { open: 2, step: 4, ts: 6 } }, settings: { basics: null } }), "CF5", "снова взялся за него");
});

test("план начинается с основ, а уроки об экзамене стоят там, где они нужны", async () => {
  const { buildPlan } = await app.lib("plan");
  const week = (plan, id) => plan.findIndex((w) => w.ids.includes(id));
  const plan = buildPlan(settings());
  assert.deepEqual(plan.flatMap((w) => w.ids).sort(), [...C.COURSE].sort());
  assert.equal(week(plan, "ST1"), 0);
  assert.equal(week(plan, "EX1"), 0, "регистрация — в первую неделю");
  assert.ok(week(plan, "ST15") <= week(plan, "QM1"));
  const exam = plan.findIndex((w) => w.mock === 1);
  assert.equal(week(plan, "EX2"), exam - 1);
  assert.equal(week(plan, "EX3"), exam);
  assert.equal(week(plan, "EX6"), plan.length - 1);
  assert.equal(plan[0].title, "Основы с нуля");
  // основы пропущены
  const short = buildPlan(settings(), true);
  assert.equal(week(short, "ST1"), -1);
  assert.equal(week(short, "QM1"), 0);
  // до экзамена неделя: план всё равно собирается
  for (const start of ["2027-08-02", "2027-08-09", "2027-08-14"]) assert.ok(buildPlan({ start, exam: "2027-08-15" }).flatMap((w) => w.ids).includes("EX5"));
});

test("вопросы вводных уроков не попадают в пробные и смешанные тренировки", async () => {
  const Se = await app.lib("session");
  const { get } = await app.lib("store");
  const own = (ids) => ids.filter((id) => /^(ST|EX)/.test(C.getQ(id).m)).length;
  for (const form of [1, 2, 3, "R"]) assert.equal(own(Se.buildExam(form).ids), 0);
  Se.startMini(60);
  assert.equal(own(get().run.ids), 0);
  Se.startNumeric({ codes: C.TOPICS.map((t) => t.code), n: 30 });
  assert.equal(own(get().run.ids), 0);
  // а тренироваться на них можно
  assert.ok(Se.startTraining({ codes: ["ST"], n: 10, timed: false, filter: "all" }));
  assert.equal(get().run.ids.length, 10);
  assert.equal(own(get().run.ids), 10);
});

test("термины основ есть в карточках, уроков об экзамене — нет", async () => {
  const { dueCards, card } = await app.lib("cards");
  const s = { lessons: { ST10: done, EX1: done }, cards: {}, cardLog: {}, settings: { newCards: 500 } };
  const list = dueCards(s).map((id) => card(id).m);
  assert.ok(list.length > 0);
  assert.deepEqual([...new Set(list)], ["ST10"]);
});

test("поиск находит вводные уроки и уроки об экзамене", async () => {
  const { find } = await app.lib("search");
  assert.ok(find("ST1").some((x) => x.href === "#/m/ST1/0"));
  assert.ok(find("паспорт").some((x) => x.href.startsWith("#/m/EX")));
});

test("поиск ведёт сразу к нужному разделу урока", async () => {
  const { find } = await app.lib("search");
  const { stepsOf } = await app.lib("steps");
  const at = stepsOf("ST9").findIndex((s) => s.kind === "sec");
  const title = stepsOf("ST9")[at].title;
  const hit = find(title)[0];
  assert.deepEqual([hit.k, hit.t, hit.href], ["s", title, `#/m/ST9/${at}`]);
  // разметка в названии раздела не видна
  assert.ok(find("а").every((x) => !/[*$`]|\[\[/.test(x.t)));
});

test("ссылка на урок в тексте показывает его название", async () => {
  const { inlineHtml } = await app.vite("/src/lib/inline.jsx");
  assert.equal(inlineHtml("Подробнее об этом в уроке [[QM2]]."), `Подробнее об этом в уроке <a href="#/m/QM2">«${C.MODULES.QM2.ru}»</a>.`);
});

test("жирный текст может содержать формулу, клавишу и ссылку", async () => {
  const { inlineHtml } = await app.vite("/src/lib/inline.jsx");
  for (const inside of ["$MR=MC$", "правило $MR=MC$ всегда", "`CPT`", "урок [[QM2]]"]) {
    const html = inlineHtml(`Запомни: **${inside}**, и точка.`);
    assert.ok(!html.includes("**"), html);
    assert.match(html, /^Запомни: <b>.+<\/b>,(<\/span>)? и точка\.$/);
  }
  // звёздочка внутри формулы и клавиши — не выделение
  assert.ok(!/<em>|<b>/.test(inlineHtml("Пара $a*b$ и $c*d$, клавиши `*` и `*`.")));
  // то, что похоже на метку внутри текста, не подменяется
  assert.match(inlineHtml("Цена 0 и $x$ и 1"), /^Цена 0 и .*katex.* и 1$/s);
});

test("число не разрывается на конце строки, а тире не начинает новую", async () => {
  const { inlineHtml } = await app.vite("/src/lib/inline.jsx");
  const nb = "\u00a0";
  assert.equal(inlineHtml("Мука стоит 20 000 USD — дорого"), `Мука стоит 20${nb}000${nb}USD${nb}— дорого`);
  assert.equal(inlineHtml("вложили 1 250 000 и 30 млн EUR"), `вложили 1${nb}250${nb}000 и 30${nb}млн${nb}EUR`);
  assert.equal(inlineHtml("It cost USD 1,000, now −USD 5"), `It cost USD${nb}1,000, now −USD${nb}5`);
  assert.match(C.placeOf("QM3"), new RegExp(`модуль${nb}3$`));
  assert.match(C.placeOf("ST3"), new RegExp(`урок${nb}3$`));
  // годы и номера остаются как есть
  assert.equal(inlineHtml("в 2026 году 15 уроков"), "в 2026 году 15 уроков");
});

test("знак препинания и тире не отрываются от формулы и клавиши", async () => {
  const { inlineHtml } = await app.vite("/src/lib/inline.jsx");
  const html = (s) => inlineHtml(s).replace(/<math[\s\S]*?<\/math>/g, "");
  const text = (s) => s.replace(/<[^>]*>/g, "");
  const LONG = "100+200+300+400";
  const glued = (s) => [...html(s).matchAll(/<span class="nowrap">([\s\S]*?)(<\/span>|<\/kbd>)([.,;:!?)»”%]+|\u00a0—)<\/span>/g)].map((m) => text(m[0]));
  for (const mark of [".", ",", ";", ":", "?", "!", ")", "»", "”", "%", ").", "\u00a0—"]) {
    assert.deepEqual(glued(`Выходит $${LONG}=2$${mark} и дальше`), [`2${mark}`], mark); // держится только последний кусок формулы, длинную можно переносить
    assert.equal(text(html(`Выходит $${LONG}=2$${mark} и дальше`)), `Выходит 100+200+300+400=2${mark} и дальше`);
  }
  assert.deepEqual(glued("Нажми `CPT`, потом `PV`."), ["CPT,", "PV."]);
  assert.deepEqual(glued("$a$, $b$"), ["a,"]);
  // после формулы обычное слово: переносить можно, обёртка не нужна
  assert.ok(!html(`Выходит $${LONG}=2$ и дальше`).includes("nowrap"));
  // формула в конце жирного текста: теги закрываются в том порядке, в котором открылись
  const bold = html(`Правило **такое: $${LONG}=2$**, и точка.`);
  assert.equal(text(bold), "Правило такое: 100+200+300+400=2, и точка.");
  const open = [];
  for (const [, close, tag] of bold.matchAll(/<(\/?)(\w+)[^>]*>/g)) close ? assert.equal(open.pop(), tag) : open.push(tag);
  assert.deepEqual(open, []);
  assert.match(bold, /<span class="nowrap"><b>.*2.*<\/b>,<\/span> и точка\.$/);
});

test("короткая формула не рвётся на две строки", async () => {
  const { inlineHtml } = await app.vite("/src/lib/inline.jsx");
  // текст каждой неразрывной обёртки
  const whole = (s) => {
    const box = new JSDOM(inlineHtml(s)).window.document.body;
    box.querySelectorAll(".katex-mathml").forEach((x) => x.remove());
    return [...box.querySelectorAll(".nowrap, .whole")].map((x) => x.textContent.replace(/\u200b/g, ""));
  };
  assert.deepEqual(whole("у call $S>X$, у put $S<X$"), ["S>X,", "S<X"]);
  assert.deepEqual(whole("Итог **такой: $n-1$**."), ["n−1."]);
  assert.deepEqual(whole("$1.1^5=1.61$ и дальше"), ["1.15=1.61"]);
  // одна плитка и так не рвётся, а длинная без переноса не влезет в экран телефона
  assert.deepEqual(whole("цена $S$ и $100+200+300+400=1000$ вместе"), []);
});

test("порядок вариантов: числа по возрастанию и в русской записи", () => {
  const q = { id: "x", opts: ["10,5%", "9,8%", "1 050%"] };
  assert.deepEqual(C.optionOrder(q), [1, 0, 2]);
  assert.deepEqual(C.optionOrder({ id: "x", opts: ["1,000", "950", "2.5"] }), [2, 1, 0]);
  const by = (...opts) => C.optionOrder({ id: "x", opts });
  assert.deepEqual(by("1\u00a0299,86 USD", "1\u00a0100,00 USD", "3\u00a0077,25 USD"), [1, 0, 2]);
  assert.deepEqual(by("USD 15,000.", "USD 60,000.", "USD 750."), [2, 0, 1]);
  assert.deepEqual(by("−USD 300,000.", "−USD 557,700.", "USD 750."), [1, 0, 2]);
  assert.deepEqual(by("0,907", "0,0035", "1,05"), [1, 0, 2]);
  assert.deepEqual(by("60 и 1", "5 и 12", "60 и 12"), [1, 0, 2]);
  assert.deepEqual(by("−3.00 and 5.50.", "0 and 2.50.", "−14.5 and 1."), [2, 0, 1]);
  assert.deepEqual(by("Корреляция 0,1", "Корреляция −0,4", "Корреляция 0,9"), [1, 0, 2]);
});
