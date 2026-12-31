// Разметка уроков: что из текста попадает в какое поле.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseContent } from "../src/lib/parse.js";
import { splitText, splitDict } from "../scripts/content-plugin.mjs";
import { hash } from "../src/lib/t.js";
import { cyLines } from "../scripts/i18n.mjs";

const TEXT = `@@ QM2 | Types of Returns | Виды доходности | 75
<< ST4, QM1
%% Зачем этот урок.
%+ посчитать доходность за период
%+ выбрать нужную среднюю
## Доходность за период
Абзац с **HPR**.
?? Акция стоила 50, стала 55. Какая доходность?
=> Прирост 5 на вложенные 50.
=> Ответ: **10%**.
@fig tvm
## Три средних
- первая - вторая
>> Пример.
>> Решение.
#= 5/50 ~ 0.1
== formulas
HPR :: R=\\frac{P_1}{P_0}-1 :: без дохода
== terms
HPR :: доходность за период
== main
- Доходности за годы перемножают.
- Геометрическая средняя не больше арифметической.
== quiz
? What is 5/50?
* 10%
- 5%
- 50%
> 5 / 50 = 10%.
#= 5/50 ~ 0.1

@@ QM3 | Benchmarking | Сравнение | 70
%% Зачем.
## Раздел
Текст.
== terms
Index :: индекс
`;
const [m, m3] = parseContent(TEXT);

test("цели, уроки до этого и главное лежат в своих полях", () => {
  assert.deepEqual(m.need, ["ST4", "QM1"]);
  assert.deepEqual(m.goals, ["посчитать доходность за период", "выбрать нужную среднюю"]);
  assert.deepEqual(m.main, ["Доходности за годы перемножают.", "Геометрическая средняя не больше арифметической."]);
  assert.equal(m.why, "Зачем этот урок.");
  assert.deepEqual([m3.need, m3.goals, m3.main], [[], [], []]);
});

test("вопрос для самопроверки хранит ответ отдельно", () => {
  const asks = m.blocks.filter((b) => b.t === "ask");
  assert.equal(asks.length, 1);
  assert.equal(asks[0].q, "Акция стоила 50, стала 55. Какая доходность?");
  assert.deepEqual(asks[0].a, ["Прирост 5 на вложенные 50.", "Ответ: **10%**."]);
  assert.deepEqual(m.blocks.map((b) => b.t), ["h", "p", "ask", "fig", "h", "ul", "ex"]);
});

test("число в конце фразы не разрывает шаг списка на два", () => {
  const ol = (s) => parseContent(`@@ QM1 | a | б | 1\n## Раздел\n${s}`)[0].blocks[1].li;
  assert.deepEqual(ol("3. Квадраты: 4, 0, 4, 1, 1. Сумма 10.\n4. Делим на 4."), ["Квадраты: 4, 0, 4, 1, 1. Сумма 10.", "Делим на 4."]);
  assert.deepEqual(ol("9. Получим 12. Новые деньги не нужны."), ["Получим 12. Новые деньги не нужны."]);
  // несколько пунктов в одной строке по-прежнему делятся
  assert.deepEqual(ol("1. **Цель**. 2. Сбор данных. 3. Вывод."), ["**Цель**.", "Сбор данных.", "Вывод."]);
});

test("текст урока делится на лёгкую и тяжёлую часть без потерь", () => {
  const { core, theory } = splitText(TEXT);
  const [c] = parseContent(core);
  const [t] = parseContent(theory);
  for (const k of ["id", "en", "ru", "min", "why", "need", "goals", "main"]) assert.deepEqual(c[k], m[k], k);
  const same = (a, b) => assert.deepEqual(a.map(({ line, ...x }) => x), b.map(({ line, ...x }) => x));
  same(c.formulas, m.formulas);
  same(c.terms, m.terms);
  same(c.quiz, m.quiz);
  same(t.blocks, m.blocks);
  // в лёгкой части от теории остались только заголовки и графики, проверочных строк нет нигде
  assert.deepEqual(c.blocks.map((b) => [b.t, b.s]), [["h", "Доходность за период"], ["fig", "tvm"], ["h", "Три средних"]]);
  assert.doesNotMatch(core + theory, /#=/);
  assert.equal(parseContent(theory).length, 2);
  assert.equal(t.quiz.length, 0);
});

test("перевод делится так же, как исходный текст", () => {
  const line = (s) => `${hash(s)}|en: ${s}`;
  const inCore = ["%% Зачем этот урок.", "## Доходность за период", "HPR :: доходность за период", "- Доходности за годы перемножают."];
  const inTheory = ["Абзац с **HPR**.", "=> Прирост 5 на вложенные 50."];
  const { core, theory } = splitDict([...inCore, ...inTheory].map(line).join("\n"), TEXT);
  for (const s of inCore) assert.ok(core.includes(line(s)), s);
  for (const s of inTheory) assert.ok(theory.includes(line(s)) && !core.includes(line(s)), s);
});

test("строки для перевода можно взять у одного урока", () => {
  const f = "content/00-basics.txt";
  const st1 = cyLines(f + ":ST1");
  assert.ok(st1.some((l) => l === "## Что такое CFA"), st1.slice(0, 5).join("\n"));
  assert.ok(!st1.some((l) => l === "## В каком порядке идти"));
  // ST1 — это не ST10 и не ST15
  assert.ok(cyLines(f + ":ST15").length > 20);
  const all = new Set(cyLines(f));
  const parts = new Set(Array.from({ length: 15 }, (_, i) => cyLines(`${f}:ST${i + 1}`)).flat());
  assert.deepEqual(parts, all);
  assert.throws(() => cyLines(f + ":ST99"), /ST99/);
  // в файлах с дополнительными вопросами после номера урока ничего нет
  const x = "content/extra/fixed.txt";
  assert.ok(cyLines(x + ":FI1").length > 0);
  assert.ok(cyLines(x + ":FI1").length < cyLines(x).length);
});
