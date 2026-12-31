// Разбор текстовой разметки уроков (content/*.txt) в структуру для приложения.
// Описание разметки — в README.

// Делит строку на части, не заходя внутрь $...$ и `...`
function splitOutside(line, cut) {
  const holes = [];
  const masked = line.replace(/\$[^$]*\$|`[^`]*`/g, (m) => `\u0001${holes.push(m) - 1}\u0002`);
  return cut(masked).map((p) => p.replace(/\u0001(\d+)\u0002/g, (_, i) => holes[+i]).trim());
}

const splitBullets = (s) => splitOutside(s, (x) => x.split(/(?:^|\s)- (?=\S)/)).filter(Boolean);
// Новый пункт начинается только со следующего по порядку номера: в «3. Осталось 1, 1. Сумма 10» пункт один
const splitNumbers = (s) =>
  splitOutside(s, (x) => {
    let next = parseInt(x, 10);
    return x.replace(/(?:^|\s)(\d{1,2})\. (?=\S)/g, (m, n) => (+n === next ? (next++, "\n") : m)).split("\n");
  }).filter(Boolean);
// Пустые ячейки остаются, строка из одних пустых — не строка
const cells = (line) => {
  const row = splitOutside(line, (x) => x.replace(/^\|/, "").replace(/\|\s*$/, "").split("|"));
  return row.some(Boolean) ? row : [];
};

export function parseContent(text) {
  const modules = [];
  let m = null;
  let mode = "theory";
  let q = null;

  const push = (b) => m.blocks.push(b);
  const last = () => m.blocks[m.blocks.length - 1];
  const bad = (n, line) => (m.bad = [...(m.bad || []), `${n}: ${line.slice(0, 60)}`]);

  text.split("\n").forEach((raw, i) => {
    const line = raw.trimEnd();
    const n = i + 1;
    if (!line.trim()) return;

    if (line.startsWith("@@ ")) {
      const [id, en, ru, min] = line.slice(3).split("|").map((s) => s.trim());
      m = { id, en, ru, min: +min, why: "", need: [], goals: [], main: [], blocks: [], formulas: [], terms: [], quiz: [], checks: [], line: n };
      modules.push(m);
      mode = "theory";
      q = null;
      return;
    }
    if (line.startsWith("%% ")) {
      m.why += (m.why ? " " : "") + line.slice(3);
      return;
    }
    if (line.startsWith("%+ ")) return m.goals.push(line.slice(3).trim());
    if (line.startsWith("<< ")) return m.need.push(...line.slice(3).split(",").map((s) => s.trim()));
    if (line.startsWith("== ")) {
      mode = line.slice(3).trim();
      q = null;
      return;
    }
    if (line.startsWith("#= ")) {
      const k = line.lastIndexOf("~");
      m.checks.push({ expr: line.slice(3, k).trim(), val: line.slice(k + 1).trim(), line: n });
      return;
    }

    if (mode === "formulas") {
      const [name, tex, note = ""] = line.split(" :: ").map((s) => s.trim());
      m.formulas.push({ name, tex, note, line: n });
      return;
    }
    if (mode === "terms") {
      const k = line.indexOf(" :: ");
      m.terms.push({ en: line.slice(0, k).trim(), ru: line.slice(k + 4).trim(), line: n });
      return;
    }
    if (mode === "main") return line.startsWith("- ") ? m.main.push(line.slice(2).trim()) : bad(n, line);
    if (mode === "quiz") {
      if (line.startsWith("? ") || line.startsWith("?! ")) {
        const mock = line.startsWith("?! ");
        q = { id: `${m.id}.${m.quiz.length + 1}`, m: m.id, q: line.slice(mock ? 3 : 2).trim(), opts: [], ok: -1, exp: "", mock, line: n };
        m.quiz.push(q);
      } else if (line.startsWith("* ")) {
        q.ok = q.opts.length;
        q.opts.push(line.slice(2).trim());
        q.nOk = (q.nOk || 0) + 1;
      } else if (line.startsWith("- ")) {
        q.opts.push(line.slice(2).trim());
      } else if (line.startsWith("> ")) {
        q.exp += (q.exp ? " " : "") + line.slice(2).trim();
      } else bad(n, line);
      return;
    }

    // Теория
    if (line.startsWith("## ")) return push({ t: "h", s: line.slice(3).trim() });
    if (line.startsWith(">> ")) {
      if (last()?.t === "ex" && last().line === n - 1) {
        last().p.push(line.slice(3));
        last().line = n;
      } else push({ t: "ex", p: [line.slice(3)], line: n });
      return;
    }
    if (line.startsWith("?? ")) return push({ t: "ask", q: line.slice(3).trim(), a: [] });
    if (line.startsWith("=> ")) return last()?.t === "ask" ? last().a.push(line.slice(3).trim()) : bad(n, line);
    if (line.startsWith("@fig ")) return push({ t: "fig", s: line.slice(5).trim() });
    if (line.startsWith("!! ")) return push({ t: "trap", s: line.slice(3) });
    if (line.startsWith("KK ")) return push({ t: "keys", s: line.slice(3) });
    if (line.startsWith("$$") && line.endsWith("$$") && line.length > 4) return push({ t: "math", s: line.slice(2, -2) });
    if (line.startsWith("|")) {
      const row = cells(line);
      if (last()?.t === "table" && last().line === n - 1) {
        last().rows.push(row);
        last().line = n;
      } else push({ t: "table", rows: [row], line: n });
      return;
    }
    if (/^- /.test(line)) {
      const items = splitBullets(line);
      if (last()?.t === "ul") last().li.push(...items);
      else push({ t: "ul", li: items });
      return;
    }
    if (/^\d{1,2}\. /.test(line)) {
      const items = splitNumbers(line);
      if (last()?.t === "ol") last().li.push(...items);
      else push({ t: "ol", li: items });
      return;
    }
    push({ t: "p", s: line });
  });
  return modules;
}

// Дополнительные вопросы (content/extra): свои номера, чтобы не сдвигать номера в уроках.
export function parseExtra(text) {
  const out = parseContent(text);
  for (const m of out) m.quiz.forEach((q, i) => (q.id = `${m.id}.x${i + 1}`));
  return out;
}

// Банковские разборы (content/bank): шаги, внутри текст и вопросы вперемешку.
// @@ B1 | Название | минуты | кратко, затем %% вступление, ## шаг, «? [FI16] вопрос».
export function parseBank(text) {
  const cases = [];
  let c = null;
  let step = null;
  let buf = [];
  let mode = "text"; // text | q | exp
  const wrap = (body) => parseContent("@@ X | x | x | 1\n" + body)[0];
  const flush = () => {
    if (buf.length) {
      if (mode === "text") {
        const m = wrap(buf.join("\n"));
        c.checks.push(...m.checks);
        if (m.blocks.length) step.items.push({ blocks: m.blocks });
      } else {
        const m = wrap("== quiz\n" + buf.join("\n"));
        c.checks.push(...m.checks);
        c.bad.push(...(m.bad || []));
        const q = m.quiz[0];
        const tag = q.q.match(/^\[([A-Z]{2}\d+)\]\s*/);
        q.m = tag?.[1];
        q.q = q.q.slice(tag?.[0].length || 0);
        q.id = `${c.id}.${++c.n}`;
        q.bank = c.id;
        step.items.push({ q });
      }
    }
    buf = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (!line) continue;
    if (line.startsWith("@@ ")) {
      if (c) flush();
      const [id, title, min, sum] = line.slice(3).split("|").map((x) => x.trim());
      c = { id, title, min: +min, sum, why: "", steps: [], checks: [], bad: [], n: 0 };
      cases.push(c);
      mode = "text";
    } else if (line.startsWith("%% ")) c.why += (c.why ? " " : "") + line.slice(3);
    else if (line.startsWith("## ")) {
      flush();
      mode = "text";
      step = { title: line.slice(3).trim(), items: [] };
      c.steps.push(step);
    } else if (line.startsWith("? ")) {
      flush();
      mode = "q";
      buf.push(line);
    } else if (mode === "exp" && !/^(> |#= )/.test(line)) {
      flush();
      mode = "text";
      buf.push(line);
    } else {
      if (mode === "q" && line.startsWith("> ")) mode = "exp";
      buf.push(line);
    }
  }
  if (c) flush();
  return cases;
}
