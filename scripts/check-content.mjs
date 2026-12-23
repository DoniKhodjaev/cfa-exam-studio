// Проверка уроков и вопросов перед сборкой: структура, формулы, расчёты.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import katex from "katex";
import { parseContent } from "../src/lib/parse.js";
import { FIG_NAMES } from "../src/lib/fig-names.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "content");
const expected = { QM: 11, EC: 8, CF: 7, FS: 12, EQ: 12, FI: 19, DE: 10, AL: 7, PC: 6, ET: 10 };
const errors = [];
const warns = [];
const seen = new Map();
let figs = 0, nq = 0, nm = 0, nc = 0;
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
}
function tex(t, where) {
  try {
    katex.renderToString(t, { throwOnError: true, strict: false });
  } catch (e) {
    errors.push(`${where}: KaTeX ${e.message.slice(0, 120)}`);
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
    for (const b of m.blocks) {
      if (b.t === "fig") {
        figs++;
        if (!FIG_NAMES.includes(b.s)) errors.push(`${w}: нет графика «${b.s}»`);
      } else if (b.t === "math") tex(b.s, w);
      else if (b.t === "table") {
        const n = b.rows[0].length;
        b.rows.forEach((r) => {
          if (r.length !== n) errors.push(`${w}: таблица, ${r.length} ячеек вместо ${n}: ${r.join(" | ").slice(0, 80)}`);
          r.forEach((c) => checkInline(c, w));
        });
      } else [b.s, ...(b.p || []), ...(b.li || [])].filter(Boolean).forEach((s) => checkInline(s, w));
    }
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
      const qw = `${f}:${q.line} (${q.id})`;
      if (q.opts.length !== 3) errors.push(`${qw}: вариантов ${q.opts.length}`);
      if (q.nOk !== 1) errors.push(`${qw}: правильных ${q.nOk || 0}`);
      if (new Set(q.opts).size !== q.opts.length) errors.push(`${qw}: одинаковые варианты`);
      if (!q.exp) errors.push(`${qw}: нет объяснения`);
      [q.q, q.exp, ...q.opts].forEach((s) => checkInline(s, qw));
      longest.all++;
      const L = q.opts.map((o) => o.length);
      if (L[q.ok] === Math.max(...L) && L.filter((x) => x === L[q.ok]).length === 1) longest.yes++;
    }
    if (nTest < 5) errors.push(`${w}: вопросов в тесте ${nTest}`);
    if (m.quiz.length - nTest < 3) errors.push(`${w}: вопросов для пробных ${m.quiz.length - nTest}`);
    for (const c of m.checks) {
      nc++;
      let v;
      try {
        v = evalExpr(c.expr);
      } catch (e) {
        errors.push(`${f}:${c.line}: не считается «${c.expr}» — ${e.message}`);
        continue;
      }
      if (!(Math.abs(v - +c.val) <= tol(c.val))) errors.push(`${f}:${c.line}: ${c.expr} = ${v}, а указано ${c.val}`);
    }
  }
}
for (const [k, n] of Object.entries(expected)) for (let i = 1; i <= n; i++) if (!seen.has(k + i)) errors.push(`нет модуля ${k}${i}`);
const simple = fs.readFileSync(path.join(dir, "simple", "simple.txt"), "utf8").trim().split("\n").map((l) => l.split(" | "));
for (const [id, t] of simple) {
  if (!seen.has(id) || !t || t.length < 80) errors.push(`simple.txt: ${id}`);
}
if (new Set(simple.map((x) => x[0])).size !== 102) errors.push(`simple.txt: ${simple.length} текстов вместо 102`);
if (seen.size !== 102) errors.push(`модулей ${seen.size}, ожидается 102`);

console.log(`Модулей ${seen.size}, графиков в уроках ${figs}, вопросов ${nq} (для пробных ${nm}), проверенных расчётов ${nc}`);
console.log(`Правильный ответ — самый длинный: ${((100 * longest.yes) / longest.all).toFixed(0)}% (случайно было бы около 33%)`);
warns.forEach((x) => console.log("  предупреждение:", x));
if (errors.length) {
  console.error(`Ошибок: ${errors.length}`);
  errors.forEach((e) => console.error("  " + e));
  process.exit(1);
}
console.log("Ошибок нет");
