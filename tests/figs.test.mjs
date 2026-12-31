// Интерактивные графики: числа на них совпадают с числами в тексте урока.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { openApp } from "./app.mjs";

let app;
before(async () => (app = await openApp()));
after(() => app.close());
const plain = (el) => el.textContent.replace(/\u00a0/g, " ");
const wait = async (ready) => {
  for (let i = 0; i < 80 && !ready(); i++) await app.act(() => new Promise((r) => setTimeout(r, 25)));
};

const withLesson = (id, f) => async () => {
  await app.act(async () => (await app.lib("content")).loadTheory(id));
  await app.go(`#/m/${id}/all`);
  await wait(() => app.$(".fig figcaption"));
  await f({
    // график, в заголовке которого есть это слово
    fig(word) {
      const el = () => app.$$(".fig").find((x) => plain(x.querySelector("figcaption")).includes(word));
      assert.ok(el(), `нет графика «${word}»`);
      return {
        out: () => Object.fromEntries([...el().querySelectorAll(".fig-out > div")].map((d) => [plain(d.querySelector("dt")), plain(d.querySelector("dd"))])),
        text: () => plain(el()),
        years: () => [...el().querySelectorAll('.tick[text-anchor="middle"]')].map(plain),
        // высота последней точки каждого цвета
        ends: () => ["blue", "red"].map((c) => [...el().querySelectorAll(`circle.f-${c}`)].at(-1)?.getAttribute("cy")),
        pick: (name) => app.act(() => [...el().querySelectorAll(".chip")].find((x) => plain(x) === name).click()),
        slide: (name, v) =>
          app.act(() => {
            const input = [...el().querySelectorAll(".slider")].find((x) => plain(x.querySelector("label")).startsWith(name)).querySelector("input");
            Object.getOwnPropertyDescriptor(app.window.HTMLInputElement.prototype, "value").set.call(input, String(v));
            input.dispatchEvent(new app.window.Event("input", { bubbles: true }));
          }),
      };
    },
  });
  assert.deepEqual(app.errors.splice(0), []);
};

test("простые и сложные проценты: числа из урока ST7", withLesson("ST7", async ({ fig }) => {
  const g = fig("сложные проценты");
  assert.deepEqual(g.out(), { "Простые проценты": "3 400", "Сложные проценты": "10 063", "Разница": "6 663" });
  await g.slide("Срок", 5);
  assert.deepEqual(g.out(), { "Простые проценты": "1 400", "Сложные проценты": "1 469", "Разница": "69" });
  // на оси только целые годы
  for (const [n, years] of [[1, "0 1"], [2, "0 1 2"], [7, "0 2 4 6"]]) {
    await g.slide("Срок", n);
    assert.equal(g.years().join(" "), years);
  }
}));

test("наклон прямой: такси из урока ST8", withLesson("ST8", async ({ fig }) => {
  const g = fig("наклон");
  assert.equal(g.out()["Уравнение"], "y = 2 + 0,50x");
  assert.equal(g.out()["x вырос на 4"], "y вырос на 2,00");
  await g.slide("Slope", -0.25);
  assert.equal(g.out()["Уравнение"], "y = 2 − 0,25x");
  assert.equal(g.out()["x вырос на 4"], "y упал на 1,00");
  await g.slide("Slope", 0);
  assert.equal(g.out()["Уравнение"], "y = 2");
  assert.equal(g.out()["x вырос на 4"], "y не изменился");
}));

test("спрос и предложение: четыре сдвига дают то же, что таблица в ST11", withLesson("ST8", async ({ fig }) => {
  const g = fig("кривая");
  // цена на кофе выросла с 2 до 3: кривая на месте
  assert.deepEqual(g.out(), { "Что сдвинулось": "точка на кривой", "Цена, USD": "2,00 → 3,00", "Чашек": "60 → 40" });
  const way = () => ["Цена, USD", "Чашек"].map((k) => { const [a, b] = g.out()[k].split(" → ").map((x) => +x.replace(",", ".")); return Math.sign(b - a); });
  for (const [name, curve, dir] of [
    ["Зарплаты выросли", "спрос, вправо", [1, 1]],
    ["Чай подешевел", "спрос, влево", [-1, -1]],
    ["Большой урожай", "предложение, вправо", [-1, 1]],
    ["Мороз", "предложение, влево", [1, -1]],
  ]) {
    await g.pick(name);
    assert.equal(g.out()["Что сдвинулось"], curve, name);
    assert.deepEqual(way(), dir, name);
  }
}));

test("деловой цикл: разрыв выпуска меняется так, как сказано в EC2", withLesson("EC2", async ({ fig }) => {
  const g = fig("Нажми на фазу цикла");
  for (const [name, gap] of [
    ["Recovery", "отрицательный, сужается"],
    ["Expansion", "положительный, расширяется"],
    ["Slowdown", "положительный, сужается"],
    ["Contraction", "отрицательный, расширяется"],
  ]) {
    await g.pick(name);
    assert.deepEqual(g.out(), { "Фаза": name, "Разрыв выпуска": gap });
  }
}));

test("денежный цикл: начальные числа как в CF4, а ноль не называют отрицательным", withLesson("CF4", async ({ fig }) => {
  const g = fig("Сколько дней бизнес работает на свои деньги");
  assert.deepEqual(g.out(), { "DOH + DSO − DPO": "30 + 20 − 25", "Cash conversion cycle": "25 дн." });
  await g.slide("Платим поставщику", 50);
  assert.equal(g.out()["Cash conversion cycle"], "0 дн.");
  assert.doesNotMatch(g.text(), /отрицательный/);
  await g.slide("Платим поставщику", 60);
  assert.equal(g.out()["Cash conversion cycle"], "−10 дн.");
  assert.match(g.text(), /Цикл отрицательный/);
}));

test("MR = MC: на графике подписано, по каким формулам он построен", withLesson("EC1", async ({ fig }) => {
  const g = fig("MR = MC");
  for (const s of ["P = 20 − Q", "MR = 20 − 2Q", "MC = 2 + Q"]) assert.ok(g.text().includes(s), s);
  await g.slide("Выпуск Q", 6);
  assert.match(g.out()["MR и MC"], /^8,0 и 8,0$/);
  assert.match(g.text(), /Точка максимума/);
}));

test("амортизация: числа как в таблице FS7, и по обоим методам списывают одну и ту же сумму", withLesson("FS7", async ({ fig }) => {
  const g = fig("Один станок, два способа");
  assert.deepEqual(g.out(), { "1-й год, straight-line": "18,0", "1-й год, double-declining": "40,0", "Последний год, DDB": "3,0" });
  for (const years of [3, 5, 8, 10])
    for (const left of [0, 10, 30]) {
      await g.slide("Срок службы", years);
      await g.slide("Ликвидационная стоимость", left);
      const [blue, red] = g.ends();
      assert.ok(blue, "точки не нашлись");
      assert.equal(red, blue, `${years} лет, остаток ${left}: DDB не дошёл до ликвидационной стоимости`);
    }
}));

test("баланс пекарни: после каждой операции стороны равны", withLesson("ST12", async ({ fig }) => {
  const g = fig("равны");
  const want = [["Взнос владелицы", "60 000", "0 + 60 000"], ["Кредит", "100 000", "40 000 + 60 000"], ["Печь", "100 000", "40 000 + 60 000"], ["Мука", "105 000", "45 000 + 60 000"]];
  for (const [name, assets, claims] of want) {
    await g.pick(name);
    assert.deepEqual(g.out(), { "Активы": assets, "Обязательства + капитал": claims }, name);
  }
  assert.match(g.text(), /Деньги 35 000/);
  assert.match(g.text(), /Поставщику 5 000/);
}));

test("разброс: среднее одинаковое, отклонение разное, как в ST14", withLesson("ST14", async ({ fig }) => {
  const g = fig("Среднее одинаковое");
  assert.deepEqual(g.out(), { "Среднее": "10,0%", "Стандартное отклонение": "1,58%" });
  await g.pick("Фонд Б");
  assert.deepEqual(g.out(), { "Среднее": "10,0%", "Стандартное отклонение": "16,96%" });
  // одно необычное значение меняет оба числа
  await g.slide("Пятый год", 40);
  assert.deepEqual(g.out(), { "Среднее": "18,0%", "Стандартное отклонение": "20,19%" });
}));

test("страница «Графики» показывает все графики, начиная с основ", async () => {
  await app.go("#/figures");
  const { FIG_NAMES } = await app.lib("fig-names");
  const { MODULES, COURSE } = await app.lib("content");
  const used = new Set(COURSE.flatMap((id) => MODULES[id].blocks.filter((b) => b.t === "fig").map((b) => b.s)));
  assert.deepEqual(FIG_NAMES.filter((n) => !used.has(n)), [], "нет ни в одном уроке");
  let n = 0;
  const chips = app.$$(".page > .chips .chip").map((x) => x.textContent.trim());
  assert.equal(chips[0], "Основы с нуля");
  for (const c of chips) {
    await app.click(c);
    await wait(() => app.$(".fig figcaption"));
    n += app.$$(".fig figcaption").length;
  }
  assert.ok(n >= used.size, `показано ${n} из ${used.size}`);
  assert.deepEqual(app.errors.splice(0), []);
});
