// Проверка уроков и вопросов перед сборкой: структура, формулы, расчёты.
// node scripts/check-content.mjs            — всё
// node scripts/check-content.mjs 01-quant   — показать ошибки только этого файла
// node scripts/check-content.mjs 01-quant.txt:QM2 — и только этого урока
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import katex from "katex";
import { parseContent, parseExtra, parseBank } from "../src/lib/parse.js";
import { FIG_NAMES } from "../src/lib/fig-names.js";
import { hash } from "../src/lib/t.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "content");
// порядок курса: урок может опираться только на те, что стоят раньше
const expected = { ST: 15, QM: 11, EC: 8, FS: 12, CF: 7, EQ: 12, FI: 19, DE: 10, AL: 7, PC: 6, ET: 10, EX: 6 };
const course = Object.entries(expected).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => k + (i + 1)));
const isExam = (id) => !/^(ST|EX)/.test(id); // модуль программы, а не вводная часть и не урок об экзамене
const errors = [];
const warns = [];
const seen = new Map();
let figs = 0, nq = 0, nm = 0, nc = 0, nb = 0;
let words = 0;
const longest = { yes: 0, all: 0 };

const { sqrt, log, exp, abs, max, min, pow } = Math;
void [sqrt, log, exp, abs, max, min, pow];

function evalExpr(e) {
  return new Function("sqrt", "log", "exp", "abs", "max", "min", `return (${e});`)(sqrt, log, exp, abs, max, min);
}
// Допуск: половина последнего указанного разряда с запасом
function tol(val) {
  const d = (val.split(".")[1] || "").length;
  return 0.6 * 10 ** -d;
}
function checkInline(s, where) {
  if ((s.match(/\$/g) || []).length % 2) errors.push(`${where}: нечётное число $`);
  for (const m of s.matchAll(/\$([^$]+)\$/g)) tex(m[1], where);
  if ((s.replace(/\$[^$]*\$/g, "").match(/\*\*/g) || []).length % 2) errors.push(`${where}: непарные ** → ${s.slice(0, 70)}`);
  if ((s.match(/`/g) || []).length % 2) errors.push(`${where}: непарные \``);
  for (const [, id] of s.matchAll(/\[\[(.*?)\]\]/g)) if (!course.includes(id)) errors.push(`${where}: ссылка на урок [[${id}]], которого нет`);
}
function tex(t, where) {
  try {
    katex.renderToString(t, { throwOnError: true, strict: false });
  } catch (e) {
    errors.push(`${where}: KaTeX ${e.message.slice(0, 120)}`);
  }
}

function checkQ(q, qw) {
  if (q.opts.length !== 3) errors.push(`${qw}: вариантов ${q.opts.length}`);
  if (q.nOk !== 1) errors.push(`${qw}: правильных ${q.nOk || 0}`);
  if (new Set(q.opts).size !== q.opts.length) errors.push(`${qw}: одинаковые варианты`);
  if (!q.exp) errors.push(`${qw}: нет объяснения`);
  [q.q, q.exp, ...q.opts].forEach((s) => checkInline(s, qw));
  longest.all++;
  const L = q.opts.map((o) => o.length);
  if (L[q.ok] === Math.max(...L) && L.filter((x) => x === L[q.ok]).length === 1) longest.yes++;
}
function checkBlocks(blocks, w) {
  for (const b of blocks) {
    if (b.t === "fig") {
      if (!w.startsWith("en ")) figs++;
      if (!FIG_NAMES.includes(b.s)) errors.push(`${w}: нет графика «${b.s}»`);
    } else if (b.t === "math") tex(b.s, w);
    else if (b.t === "table") {
      const n = b.rows[0].length;
      b.rows.forEach((r) => {
        if (r.length !== n) errors.push(`${w}: таблица, ${r.length} ячеек вместо ${n}: ${r.join(" | ").slice(0, 80)}`);
        r.forEach((c) => checkInline(c, w));
      });
    } else [b.s, b.q, ...(b.p || []), ...(b.a || []), ...(b.li || [])].filter(Boolean).forEach((s) => checkInline(s, w));
  }
}
// Урок должен учить с нуля: сказано, чему научишься и что нужно знать, есть вопросы по ходу и вывод
const MIN_WORDS = { exam: 800, other: 500 };
const wordsOf = (m) => m.blocks.flatMap((b) => [b.s, b.q, ...(b.p || []), ...(b.a || []), ...(b.li || []), ...(b.rows || []).flat()]).filter(Boolean).join(" ").split(/\s+/).length;
function checkLesson(m, w) {
  const secs = [];
  for (const b of m.blocks) {
    if (b.t === "h") secs.push([b.s, 0]);
    else if (secs.length) secs.at(-1)[1]++;
    else return errors.push(`${w}: текст до первого заголовка ##`);
  }
  if (secs.length < 5) errors.push(`${w}: разделов ## ${secs.length}, нужно хотя бы 5`);
  for (const [title, n] of secs) if (!n) errors.push(`${w}: пустой раздел «${title}»`);
  if (m.goals.length < 3 || m.goals.length > 6) errors.push(`${w}: целей %+ ${m.goals.length}, нужно от 3 до 6`);
  if (m.main.length < 3 || m.main.length > 8) errors.push(`${w}: выводов в == main ${m.main.length}, нужно от 3 до 8`);
  const asks = m.blocks.filter((b) => b.t === "ask");
  if (asks.length < 2) errors.push(`${w}: вопросов для самопроверки ?? ${asks.length}, нужно хотя бы 2`);
  for (const b of asks) if (!b.a.length) errors.push(`${w}: вопрос без ответа => «${b.q.slice(0, 50)}»`);
  for (const id of m.need) if (!(course.indexOf(id) >= 0 && course.indexOf(id) < course.indexOf(m.id))) errors.push(`${w}: урок ${id} из << не стоит в курсе раньше`);
  const n = wordsOf(m);
  words += n;
  const least = isExam(m.id) ? MIN_WORDS.exam : MIN_WORDS.other;
  if (n < least) errors.push(`${w}: слов в теории ${n}, нужно хотя бы ${least}`);
}
function checkCalcs(checks, w) {
  for (const c of checks) {
    nc++;
    let v;
    try {
      v = evalExpr(c.expr);
    } catch (e) {
      errors.push(`${w}: не считается «${c.expr}» — ${e.message}`);
      continue;
    }
    if (!(Math.abs(v - +c.val) <= tol(c.val))) errors.push(`${w}: ${c.expr} = ${v}, а указано ${c.val}`);
  }
}

for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".txt")).sort()) {
  for (const m of parseContent(fs.readFileSync(path.join(dir, f), "utf8"))) {
    const w = `${f}:${m.id}`;
    if (seen.has(m.id)) errors.push(`${w}: повтор модуля`);
    seen.set(m.id, m);
    if (!m.en || !m.ru || !m.min || !m.why) errors.push(`${w}: неполный заголовок`);
    if (!m.terms.length) errors.push(`${w}: нет терминов`);
    for (const b of m.bad || []) errors.push(`${w}: строка не распознана ${b}`);
    checkLesson(m, w);
    checkBlocks(m.blocks, w);
    [m.why, ...m.goals, ...m.main].forEach((s) => checkInline(s, w));
    for (const x of m.formulas) {
      if (!x.tex) errors.push(`${w}: формула без текста, строка ${x.line}`);
      else tex(x.tex, `${w}:${x.line}`);
      checkInline(x.note, `${w}:${x.line}`);
    }
    for (const x of m.terms) if (!x.en || !x.ru) errors.push(`${w}: термин, строка ${x.line}`);
    let nTest = 0;
    for (const q of m.quiz) {
      nq++;
      if (q.mock) nm++;
      else nTest++;
      checkQ(q, `${w}:${q.line} (${q.id})`);
    }
    if (nTest < 5) errors.push(`${w}: вопросов в тесте ${nTest}`);
    if (isExam(m.id) && m.quiz.length - nTest < 3) errors.push(`${w}: вопросов для пробных ${m.quiz.length - nTest}`);
    checkCalcs(m.checks, w);
  }
}
for (const id of course) if (!seen.has(id)) errors.push(`нет модуля ${id}`);

// Дополнительные вопросы: только для существующих модулей и без дублей
const stems = new Map([...seen.values()].flatMap((m) => m.quiz.map((q) => [q.q.toLowerCase(), q.id])));
const extraN = {};
const extraDir = path.join(dir, "extra");
for (const f of fs.readdirSync(extraDir).filter((x) => x.endsWith(".txt")).sort()) {
  for (const m of parseExtra(fs.readFileSync(path.join(extraDir, f), "utf8"))) {
    const w = `extra/${f}:${m.id}`;
    if (!seen.has(m.id)) errors.push(`${w}: нет такого модуля`);
    if (extraN[m.id]) errors.push(`${w}: модуль встречается дважды`);
    extraN[m.id] = m.quiz.length;
    if (m.blocks.length) errors.push(`${w}: текст вне вопросов`);
    for (const b of m.bad || []) errors.push(`${w}: строка не распознана ${b}`);
    for (const q of m.quiz) {
      nq++;
      if (q.mock) errors.push(`${w}:${q.line}: вопросы для пробных здесь не хранятся`);
      const k = q.q.toLowerCase();
      if (stems.has(k)) errors.push(`${w}:${q.line}: повторяет ${stems.get(k)}`);
      stems.set(k, q.id);
      checkQ(q, `${w}:${q.line} (${q.id})`);
    }
    checkCalcs(m.checks, w);
  }
}

// Банковские разборы
const bank = parseBank(fs.readFileSync(path.join(dir, "bank", "cases.txt"), "utf8"));
bank.forEach((c, i) => {
  if (c.id !== `B${i + 1}` || !c.title || !c.min || !c.sum || !c.why) errors.push(`bank ${c.id}: неполный заголовок`);
  c.bad.forEach((b) => errors.push(`bank ${c.id}: строка не распознана ${b}`));
  if (c.steps.at(-1).title !== "На работе") errors.push(`bank ${c.id}: последний шаг должен быть «На работе»`);
  checkInline(c.why, `bank ${c.id}`);
  for (const st of c.steps) {
    const w = `bank ${c.id}, «${st.title}»`;
    if (!st.items.length) errors.push(`${w}: пустой шаг`);
    for (const it of st.items) {
      if (it.blocks) checkBlocks(it.blocks, w);
      else {
        nb++;
        if (!seen.has(it.q.m)) errors.push(`${w}: у вопроса ${it.q.id} нет модуля`);
        checkQ(it.q, `${w} (${it.q.id})`);
      }
    }
  }
  checkCalcs(c.checks, `bank ${c.id}`);
});

const simple = fs.readFileSync(path.join(dir, "simple", "simple.txt"), "utf8").trim().split("\n").map((l) => l.split(" | "));
for (const [id, t] of simple) {
  if (!seen.has(id) || !t || t.length < 80) errors.push(`simple.txt: ${id}`);
}
if (new Set(simple.map((x) => x[0])).size !== course.length) errors.push(`simple.txt: ${simple.length} текстов вместо ${course.length}`);
if (seen.size !== course.length) errors.push(`модулей ${seen.size}, ожидается ${course.length}`);

// ---------- Английские тексты: переведено всё, структура та же, формулы собираются ----------
const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const enName = (f) => path.join("en", f.replace(/[\\/]/g, "-"));
const toEn = (f) => {
  const d = new Map((fs.existsSync(path.join(dir, enName(f))) ? read(enName(f)) : "").split("\n").filter(Boolean).map((l) => [l.slice(0, l.indexOf("|")), l.slice(l.indexOf("|") + 1)]));
  return read(f).split("\n").map((l) => d.get(hash(l.trimEnd())) ?? l).join("\n");
};
const CY = /[А-Яа-яЁё]/;
const shape = (m) => JSON.stringify([m.need, m.goals.length, m.main.length, m.blocks.map((b) => [b.t, b.rows?.length, b.li?.length, b.p?.length, b.a?.length]), m.formulas.length, m.terms.length, m.quiz.map((q) => [q.id, q.ok, q.opts.length])]);
let nEn = 0;
const textFiles = fs.readdirSync(dir).filter((x) => x.endsWith(".txt"));
for (const f of [...textFiles, ...fs.readdirSync(extraDir).filter((x) => x.endsWith(".txt")).map((x) => "extra/" + x)].sort()) {
  const parse = f.startsWith("extra/") ? parseExtra : parseContent;
  const en = toEn(f);
  let id = "";
  en.split("\n").forEach((l, i) => {
    id = l.match(/^@@ ([A-Z]{2}\d+) \|/)?.[1] || id;
    if (CY.test(l) && !l.startsWith("@@ ")) errors.push(`${f}:${id}:${i + 1}: нет перевода → ${l.slice(0, 60)}`);
  });
  const ru = parse(read(f));
  parse(en).forEach((m, i) => {
    const w = `en ${f}:${m.id}`;
    nEn++;
    if (shape(m) !== shape(ru[i])) errors.push(`${w}: структура отличается от русской`);
    checkBlocks(m.blocks, w);
    [m.why, ...m.goals, ...m.main].forEach((s) => checkInline(s, w));
    m.formulas.forEach((x) => (tex(x.tex, w), checkInline(x.note, w)));
    m.terms.forEach((x) => checkInline(x.en + " " + x.ru, w));
    m.quiz.forEach((q) => [q.q, q.exp, ...q.opts].forEach((s) => checkInline(s, w)));
  });
}
for (const f of ["bank/cases.txt", "simple/simple.txt"]) toEn(f).split("\n").forEach((l, i) => CY.test(l) && errors.push(`${f}:${i + 1}: нет перевода → ${l.slice(0, 60)}`));
parseBank(toEn("bank/cases.txt")).forEach((c, i) => {
  if (c.steps.length !== bank[i].steps.length) errors.push(`en bank ${c.id}: число шагов`);
  for (const st of c.steps) for (const it of st.items) {
    if (it.blocks) checkBlocks(it.blocks, `en bank ${c.id}`);
    else [it.q.q, it.q.exp, ...it.q.opts].forEach((s) => checkInline(s, `en bank ${c.id}`));
  }
});

// «05-fixed» — это только 05-fixed.txt, а не 05-fixed-risk.txt; «DE1» — это не DE10
const only = process.argv.slice(2).map((x) => (/\d$/.test(x) || x.includes(".") ? x : x + ".txt"));
if (only.length) {
  const about = (e, x) => e.includes(x) && !/^\d/.test(e.slice(e.indexOf(x) + x.length));
  const mine = errors.filter((e) => only.some((x) => about(e, x)));
  console.log(mine.length ? `Ошибок в ${only.join(", ")}: ${mine.length}\n` + mine.map((e) => "  " + e).join("\n") : `${only.join(", ")}: ошибок нет`);
  process.exit(mine.length ? 1 : 0);
}
console.log(`Модулей ${seen.size}, слов в теории ${words}, графиков в уроках ${figs}, вопросов ${nq} (для пробных ${nm}), разборов ${bank.length} (вопросов ${nb}), проверенных расчётов ${nc}`);
console.log(`Правильный ответ — самый длинный: ${((100 * longest.yes) / longest.all).toFixed(0)}% (случайно было бы около 33%)`);
warns.forEach((x) => console.log("  предупреждение:", x));
if (errors.length) {
  console.error(`Ошибок: ${errors.length}`);
  errors.forEach((e) => console.error("  " + e));
  process.exit(1);
}
console.log(`Английских текстов проверено: ${nEn} и ${bank.length} разборов`);
console.log("Ошибок нет");
