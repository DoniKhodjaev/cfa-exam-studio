// Путь ученика: от первого открытия сайта до урока об экзамене. Один сайт на все проверки, прогресс каждый раз заново.
import { test, before, after, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { openApp } from "./app.mjs";

let app, St, C;
before(async () => {
  app = await openApp();
  St = await app.lib("store");
  C = await app.lib("content");
});
after(() => app.close());
beforeEach(async () => {
  app.errors.length = 0;
  await app.act(() => St.resetAll());
});

const done = { open: 1, read: 1, passed: 1 };
const all = (ids) => Object.fromEntries(ids.map((id) => [id, done]));
const main = () => app.$("main").textContent.replace(/\u00a0/g, " ");
const name = (id) => C.MODULES[id].ru;
// открыть страницу с таким прогрессом и убедиться, что она работает
async function open(hash, saved) {
  if (saved) await app.act(() => St.set(saved));
  await app.go("#/more");
  await app.go(hash);
  assert.deepEqual(app.errors, [], hash);
}
const lesson = async (id, at = "", saved) => {
  await app.act(() => C.loadTheory(id));
  await open(`#/m/${id}/${at}`, saved);
};
const step = async (id, kind) => (await app.lib("steps")).stepsOf(id).findIndex((s) => s.kind === kind);
const href = (sel) => app.$$(sel).map((a) => a.getAttribute("href"));

// ---------- Главная ----------
test("новичок видит на главной первый урок основ, а не видео", async () => {
  await open("#/");
  const hero = app.$(".hero");
  assert.match(hero.textContent, /Основы с нуля, урок\s1/);
  assert.ok(hero.textContent.includes(name("ST1")));
  assert.ok(hero.textContent.includes(C.MODULES.ST1.simple));
  assert.equal(app.$$("main .player, main .cover").length, 0);
  assert.equal(app.button("Начать урок").getAttribute("href"), "#/m/ST1");
});

test("новичку объясняют, из чего состоит курс, а потом не мешают", async () => {
  await open("#/");
  assert.match(main(), /15 уроков/);
  assert.match(main(), /102 урока/);
  assert.match(main(), /6 уроков/);
  await open("#/", { lessons: all(["ST1"]) });
  assert.equal(app.$$(".welcome").length, 0);
});

test("кто знает основы, начинает сразу с программы", async () => {
  await open("#/");
  await app.click("Основы я знаю");
  assert.equal(St.get().settings.basics, false);
  assert.ok(app.$(".hero").textContent.includes(name("QM1")));
  assert.match(app.$(".hero").textContent, /Количественные методы, модуль\s1/);
  assert.equal(app.$$(".welcome").length, 0);
});

test("пока идут основы, задания на день — из основ", async () => {
  await open("#/", { lessons: all(["ST1", "ST2"]) });
  assert.doesNotMatch(app.$(".day").textContent, /без вариантов/);
  await app.click("Решать");
  assert.ok(St.get().run.ids.every((id) => C.getQ(id).m.startsWith("ST")));
  // начал тему экзамена — появились расчёты
  await open("#/", { run: null, lessons: all([...C.BASICS.ids, "QM1"]) });
  assert.match(app.$(".day").textContent, /без вариантов/);
  await app.click("Решать");
  assert.ok(St.get().run.ids.every((id) => C.getQ(id).m.startsWith("QM")));
});

test("задания на день — из прочитанных уроков", async () => {
  const from = () => [...new Set(St.get().run.ids.map((id) => C.getQ(id).m))].sort();
  await open("#/", { lessons: all(["ST1", "ST2", "ST3"]) });
  await app.click("Решать");
  assert.deepEqual(from().filter((m) => !["ST1", "ST2", "ST3"].includes(m)), []);
  // расчёты появляются после первого урока, где считают, и только из него
  await open("#/", { run: null });
  assert.match(app.$(".day").textContent, /без вариантов/);
  await app.click("Считать");
  assert.deepEqual(from(), ["ST3"]);
  // в прочитанном мало вопросов: добавляются из ближайшего урока
  await open("#/", { run: null, lessons: all(["ST1"]) });
  await app.click("Решать");
  assert.deepEqual(from(), ["ST1", "ST2"]);
  await open("#/", { run: null, lessons: all(["QM1", "QM3"]) });
  await app.click("Решать");
  assert.deepEqual(from().filter((m) => m !== "QM1" && m !== "QM3"), []);
});

test("смешанная тренировка и расчёты — из прочитанного, пока не прочитан весь курс", async () => {
  const from = () => [...new Set(St.get().run.ids.map((id) => C.getQ(id).m))];
  const quick = (name) => app.act(() => app.$$(".quick button").find((b) => b.textContent.startsWith(name)).click());
  const read = ["QM1", "QM2", "QM3", "EC1", "EC2"];
  await open("#/practice", { run: null, lessons: all([...C.BASICS.ids, ...read]) });
  assert.match(app.$(".quick").textContent, /20 вопросов из прочитанных тем/);
  await quick("Смешанная");
  assert.equal(St.get().run.ids.length, 20);
  assert.deepEqual(from().filter((m) => !read.includes(m)), []);
  await open("#/practice", { run: null });
  await quick("Расчёты без вариантов");
  assert.deepEqual(from().filter((m) => !read.includes(m)), []);
  // из программы ничего не прочитано или прочитано всё: вопросы из всех тем
  for (const ids of [C.BASICS.ids, C.COURSE]) {
    await open("#/practice", { run: null, lessons: all(ids) });
    assert.match(app.$(".quick").textContent, /20 вопросов из всех тем/);
    await quick("Смешанная");
    assert.equal(new Set(from().map((m) => m.slice(0, 2))).size, C.TOPICS.length);
  }
});

test("слабые темы — из прочитанного, пока не прочитан весь курс", async () => {
  const weak = () => app.$$(".quick button").find((b) => b.textContent.startsWith("Слабые темы"));
  const read = ["QM1", "QM2", "EC1"];
  await open("#/practice", { run: null, lessons: all([...C.BASICS.ids, ...read]) });
  assert.match(weak().textContent, /количественные методы, экономика$/);
  await app.act(() => weak().click());
  assert.deepEqual(St.get().run.ids.map((id) => C.getQ(id).m).filter((m) => !read.includes(m)), []);
  // прочитано всё: три темы с самой низкой точностью
  const hist = C.TOPICS.flatMap((t, i) => Array.from({ length: 10 }, (_, k) => [1, t.ids[0], k < i ? 1 : 0]));
  await open("#/practice", { run: null, lessons: all(C.COURSE), hist });
  assert.match(weak().textContent, /количественные методы, экономика, финансовая отчётность$/);
});

test("урок на сегодня сдан: в плане назван следующий", async () => {
  const now = Date.now();
  await open("#/", { lessons: { ST1: { open: now, read: now, passed: now } } });
  const row = app.$$(".day li").find((x) => x.querySelector("h3").textContent === "Урок сдан");
  assert.equal(row.querySelector("p").textContent, `Следующий: ${name("ST2")}`);
});

test("срок регистрации виден на главной, а отметить дело можно там и в плане", async () => {
  mock.timers.enable({ apis: ["Date"], now: new Date(2027, 0, 5, 12).getTime() });
  await new Promise((r) => setTimeout(r)); // Node пишет в консоль, что подмена времени — пробная возможность
  app.errors.length = 0;
  try {
    const row = () => app.$$(".day li").find((x) => /Зарегистрироваться/.test(x.textContent));
    // в первый день о деньгах не говорим
    await open("#/");
    assert.equal(row(), undefined);
    await open("#/", { lessons: { ST1: { open: 1, step: 2 } } });
    assert.match(row().textContent, /До 20\u00a0января/);
    assert.equal(row().querySelector("a").getAttribute("href"), "#/m/EX1");
    await app.act(() => row().querySelector("button").click());
    assert.equal(row(), undefined);

    const box = (re) => app.$$(".errands label").find((x) => re.test(x.textContent)).querySelector("input");
    await open("#/plan");
    assert.equal(box(/Зарегистрироваться/).checked, true);
    assert.equal(box(/калькулятор/).checked, false);
    await app.act(() => box(/калькулятор/).click());
    assert.equal(box(/калькулятор/).checked, true);
    await app.act(() => box(/Зарегистрироваться/).click());
    assert.equal(box(/Зарегистрироваться/).checked, false);
    // другое окно: дела начинаются заново
    await open("#/plan", { settings: { ...St.get().settings, exam: "2027-11-15" } });
    assert.equal(app.$$(".errands input").filter((x) => x.checked).length, 0);
  } finally {
    mock.timers.reset();
  }
});

test("путь по курсу считает все уроки, а пропущенные основы не считает", async () => {
  await open("#/", { lessons: all(["ST1", "ST2", "ST3"]) });
  assert.match(app.$(".path-top").textContent, /3 из 123/);
  await open("#/", { lessons: all(["QM1"]), settings: { ...St.get().settings, basics: false } });
  assert.match(app.$(".path-top").textContent, /1 из 108/);
});

test("все уроки сданы: главная ведёт к пробным", async () => {
  await open("#/", { lessons: all(C.COURSE) });
  assert.ok(app.button("К пробным экзаменам"));
  // без основ курс тоже считается пройденным
  await open("#/", { lessons: all([...C.ORDER, ...C.EXAM.ids]), settings: { ...St.get().settings, basics: false } });
  assert.ok(app.button("К пробным экзаменам"));
});

test("карточка в меню ведёт к следующему уроку, даже если есть недосмотренное видео", async () => {
  const { VIDEOS } = await app.lib("videos");
  const id = VIDEOS.QM1[0].id;
  await open("#/plan", { videos: { [id]: { m: "QM1", t: 100, d: 500, ts: 5 } } });
  assert.equal(app.$(".resume h2").textContent, "Дальше по курсу");
  assert.ok(app.$(".resume").textContent.includes(name("ST1")));
  assert.equal(app.$$(".resume .cover").length, 0);
  // к ролику возвращает страница «Видео»
  await app.go("#/videos");
  assert.match(app.$("main").textContent, /Продолжить с 1:40/);
});

// ---------- Карта курса ----------
test("урок прочитан, а тест не сдан: в меню не 100%, а «Сдать тест»", async () => {
  const { stepsOf } = await app.lib("steps");
  const last = stepsOf("ST7").length - 1;
  await open("#/learn", { lessons: { ...all(C.BASICS.ids.slice(0, 6)), ST7: { open: 1, read: 1, step: last } } });
  assert.doesNotMatch(app.$(".resume").textContent, /100%/);
  assert.match(app.$(".resume").textContent, new RegExp(`${Math.round((100 * last) / (last + 1))}%.*Сдать тест`));
  await open("#/learn", { lessons: { ...all(C.BASICS.ids.slice(0, 6)), ST7: { open: 1, step: 2 } } });
  assert.match(app.$(".resume").textContent, /Продолжить/);
});

test("карта курса: основы, программа, экзамен по порядку", async () => {
  await open("#/learn");
  assert.deepEqual(app.$$("main h2").map((h) => h.textContent), ["Основы с нуля", "Программа экзамена", "Экзамен"]);
  const links = href("main a").filter((h) => h.startsWith("#/learn/"));
  assert.deepEqual(links, ["#/learn/ST", ...C.TOPICS.map((t) => `#/learn/${t.code}`), "#/learn/EX"]);
});

test("основы можно пропустить и вернуть", async () => {
  const { nextLesson } = await app.lib("plan");
  await open("#/learn");
  await app.click("Пропустить основы");
  assert.equal(nextLesson(St.get()), "QM1");
  await app.click("Вернуть основы в план");
  assert.equal(nextLesson(St.get()), "ST1");
});

test("у основ есть общий тест, но нет веса на экзамене", async () => {
  await open("#/learn/ST");
  assert.doesNotMatch(main(), /[Вв]ес на экзамене|undefined|NaN/);
  assert.equal(href(".lrows a").length, 15);
  assert.equal(app.$$(".lrows .cover").length, 0);
  await app.click("Начать тест по основам");
  assert.equal(St.get().run.topic, "ST");
  assert.equal(St.get().run.ids.length, 30);
});

test("тест по основам на 80%: сайт предлагает их пропустить", async () => {
  const Se = await app.lib("session");
  const solve = async (ok) => {
    await app.act(() => {
      Se.startTopicTest("ST");
      St.get().run.ids.forEach((id, i) => Se.pick(i, i < ok ? C.getQ(id).ok : (C.getQ(id).ok + 1) % 3));
      Se.finishRun();
    });
    await open("#/run");
  };
  await solve(23); // 77%
  assert.ok(!app.button("Пропустить основы"));
  await solve(24); // 80%
  await app.click("Пропустить основы");
  assert.equal(St.get().settings.basics, false);
});

test("основы пропустил, но сдал все: они не пропущены и входят в счёт", async () => {
  const saved = { lessons: all([...C.BASICS.ids, "QM1"]), settings: { ...St.get().settings, basics: false } };
  await open("#/learn", saved);
  assert.doesNotMatch(main(), /Основы пропущены|Пропустить основы/);
  await open("#/");
  assert.match(app.$(".path-top").textContent, /16 из 123/);
});

test("страница уроков об экзамене: шесть уроков, без тестов темы", async () => {
  await open("#/learn/EX");
  assert.equal(href(".lrows a").length, 6);
  assert.doesNotMatch(main(), /Тест по|Практика по теме|[Вв]ес на экзамене|undefined|NaN/);
});

// ---------- Урок ----------
test("переход из поиска в середину урока — ещё не чтение", async () => {
  const { nextLesson } = await app.lib("plan");
  const ST1 = { open: 5, step: 2, max: 2, ts: 5 };
  await lesson("QM1", 4, { lessons: { ST1 } });
  assert.equal(nextLesson(St.get()), "ST1");
  assert.equal(app.$$(".step-bar .did").length, 0);
  // пошёл дальше — значит, читает
  await app.go("#/m/QM1/5");
  assert.equal(nextLesson(St.get()), "QM1");
  assert.equal(St.get().lessons.QM1.step, 5);
  // место в начатом уроке не теряется
  await lesson("ST1", 6);
  assert.equal(St.get().lessons.ST1.step, 2);
  await lesson("ST1", 3);
  assert.equal(St.get().lessons.ST1.step, 3);
});

test("формула в определении термина — формула, а не знаки доллара", async () => {
  const { stepsOf } = await app.lib("steps");
  const { find } = await app.lib("search");
  const words = C.COURSE.flatMap((id) => C.MODULES[id].terms.filter((t) => t.ru.includes("$")).map((t) => ({ id, t })));
  assert.ok(words.length > 5);
  const clean = (where) => assert.doesNotMatch(app.$("main").textContent, /\$/, where);
  for (const id of new Set(words.map((w) => w.id))) {
    await lesson(id);
    for (const [i, s] of stepsOf(id).entries()) {
      if (s.kind !== "sum" && !s.recall) continue;
      await app.go(`#/m/${id}/${i}`);
      clean(`${id}, шаг ${i}`);
      // неверный ответ показывает второе определение
      const wrong = app.$$(".recall-opts button").find((b) => b.textContent !== s.recall?.en);
      if (wrong) await app.act(() => wrong.click());
      clean(`${id}, шаг ${i}, ответ`);
    }
  }
  const { id, t } = words[2];
  await open("#/cards", { lessons: all([id]), cards: { [`t:${id}:${t.en}`]: { b: 1, due: "2020-01-01" } } });
  assert.equal(app.$(".card-front").textContent, t.en);
  await app.act(() => app.$$("main .btn").at(-1).click());
  assert.ok(app.$(".card-back"), "ответ не открылся");
  clean("карточка");
  await open("#/formulas");
  await app.click("Термины");
  clean("справочник");
  for (const w of words) assert.doesNotMatch(find(w.t.en)[0].sub, /\$/, w.t.en);
});

test("урок начинается с целей и нужных уроков, видео — после текста", async () => {
  await lesson("QM2", 0, { lessons: all(["QM1"]) });
  const m = C.MODULES.QM2;
  for (const g of m.goals) assert.ok(main().includes(g.replace(/[*$`].*/, "")), g);
  assert.ok(m.need.length);
  assert.deepEqual(href(".need a"), m.need.map((id) => `#/m/${id}`));
  const start = app.button("Начать");
  const video = app.$(".lesson-video");
  assert.ok(start.compareDocumentPosition(video) & app.window.Node.DOCUMENT_POSITION_FOLLOWING, "видео стоит раньше кнопки «Начать»");
});

test("у вводного урока нет раздела с видео, и он открывается", async () => {
  await lesson("ST7", 0);
  assert.equal(app.$$(".lesson-video").length, 0);
  assert.doesNotMatch(main(), /[Вв]идео/);
  await lesson("ST7", 1);
  assert.equal(app.$$(".vrows").length, 0);
});

test("с первого шага можно сразу перейти к тесту", async () => {
  await lesson("ST3", 0);
  assert.equal(app.button("Сразу к тесту").getAttribute("href"), `#/m/ST3/${await step("ST3", "test")}`);
});

test("самопроверка: ответ скрыт, пока его не откроешь", async () => {
  await app.act(() => C.loadTheory("ST2"));
  const { stepsOf } = await app.lib("steps");
  const at = stepsOf("ST2").findIndex((s) => s.blocks?.some((b) => b.t === "ask"));
  const b = stepsOf("ST2")[at].blocks.find((x) => x.t === "ask");
  const first = b.a[0].replace(/[*$`].*/, "");
  await lesson("ST2", at);
  assert.ok(main().includes(b.q.replace(/[*$`].*/, "")));
  assert.ok(!main().includes(first), "ответ виден сразу");
  await app.click("Показать ответ");
  assert.ok(main().includes(first));
  await app.click("Скрыть ответ");
  assert.ok(!main().includes(first));
});

test("итоги урока начинаются с главного", async () => {
  await lesson("ST2", await step("ST2", "sum"));
  assert.equal(app.$("article h2").textContent, "Главное");
  assert.equal(app.$$(".main-points li").length, C.MODULES.ST2.main.length);
  // и в уроке одной страницей
  await lesson("ST2", "all");
  assert.equal(app.$$(".main-points li").length, C.MODULES.ST2.main.length);
});

test("перед тестом сказано, на каком языке вопросы", async () => {
  await lesson("ST2", await step("ST2", "test"));
  assert.doesNotMatch(app.$("article").textContent, /английском/);
  await lesson("QM1", await step("QM1", "test"));
  assert.match(app.$("article").textContent, /на английском, как на экзамене/);
});

test("после основ идёт программа, после этики — экзамен", async () => {
  const next = async (id) => {
    await lesson(id, await step(id, "test"));
    return app.button("Следующий урок")?.getAttribute("href");
  };
  assert.equal(await next("ST15"), "#/m/QM1");
  assert.equal(await next("ET10"), "#/m/EX1");
  assert.equal(await next("EX6"), undefined);
  await lesson("QM1", "all");
  assert.deepEqual(href(".pager a"), ["#/m/ST15", "#/m/QM2"]);
});

test("после сданного теста сайт ведёт к следующему уроку курса", async () => {
  const run = (m) => ({ kind: "module", m, ids: [`${m}.1`], picks: { 0: { p: 0, ok: true } }, seed: 1, i: 0, spent: 9, done: true, score: 1, fb: "now", back: `#/m/${m}` });
  await open("#/run", { run: run("ST15") });
  assert.ok(app.$$("a").some((a) => a.textContent.startsWith("Следующий урок") && a.getAttribute("href") === "#/m/QM1"));
  // тест не сдан, а видео у вводного урока нет
  await open("#/run", { run: { ...run("ST4"), picks: { 0: { p: 0, ok: false } }, score: 0 } });
  assert.match(main(), /До зачёта нужно 70%/);
});

// ---------- Остальные страницы ----------
test("адрес видео вводного урока открывает раздел видео без ошибки", async () => {
  await open("#/videos/ST1");
  assert.equal(app.$("h1").textContent, "Видео");
  assert.ok(app.$(".player"));
  await open("#/videos");
  assert.ok(app.$(".player"));
});

test("план начинается с основ, а после пропуска — с программы", async () => {
  await open("#/plan");
  assert.equal(href(".plan .key")[0], "#/m/ST1");
  await open("#/plan", { settings: { ...St.get().settings, basics: false } });
  assert.equal(href(".plan .key")[0], "#/m/QM1");
});

test("в плане месяц не обрезан, а цвета уроков объяснены", async () => {
  await open("#/plan");
  const text = app.$("main").textContent.replace(/\u00a0/g, " ");
  assert.match(text, /\d авг\./);
  assert.doesNotMatch(text, /\d ав(?!г)/);
  // у каждого цвета, которым может быть закрашен урок, есть подпись
  assert.deepEqual(app.$$(".legend .key").map((x) => x.className), ["key k-new", "key k-open", "key k-read", "key k-passed"]);
  // квадратик и подпись — одно целое, на узком экране они не расходятся по строкам
  assert.deepEqual(app.$$(".legend > span").map((x) => [x.querySelectorAll(".key").length, x.textContent.trim()]), [[1, "не начат"], [1, "открыт"], [1, "прочитан"], [1, "тест сдан"]]);
});

test("термины основ есть в словаре", async () => {
  await open("#/formulas");
  assert.equal(app.$("main section h2").textContent, "Основы с нуля");
});

test("ошибки из основ можно разобрать все сразу", async () => {
  await open("#/review", { err: { "ST3.1": { m: "ST3", step: 0, due: "2020-01-01", n: 1, ts: 1 } } });
  assert.match(main(), /Основы с нуля/);
  await app.click("Решить любые 30");
  assert.deepEqual(St.get().run.ids, ["ST3.1"]);
});

test("пока идут основы, «Практика» предлагает тренировку по ним", async () => {
  await open("#/practice");
  await app.click("Тренировка по основам");
  assert.ok(St.get().run.ids.every((id) => C.getQ(id).m.startsWith("ST")));
  await open("#/practice", { run: null, settings: { ...St.get().settings, basics: false } });
  assert.ok(!app.button("Тренировка по основам"));
});
